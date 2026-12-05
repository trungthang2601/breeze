package collectors

import (
	"bytes"
	"encoding/json"
	"strings"
)

// gpuNameList is the GPU-name field of the batched WMI query. It exists to
// tolerate both shapes Windows can emit: a JSON array ("GPUNames":["a","b"])
// and — critically — a bare scalar string. Windows PowerShell 5.1 (the default
// shell on essentially every managed endpoint) collapses a single-element array
// to a scalar during ConvertTo-Json, so a one-GPU host (the common case) emits
// "GPUNames":"Intel UHD" rather than ["Intel UHD"]. Decoding straight into a
// []string would fail on those hosts and, because the caller treats any parse
// error as fatal, would drop the entire hardware record (serial, model, …).
type gpuNameList []string

// UnmarshalJSON accepts a JSON array, a bare string, or null/empty.
func (g *gpuNameList) UnmarshalJSON(data []byte) error {
	trimmed := bytes.TrimSpace(data)
	if len(trimmed) == 0 || bytes.Equal(trimmed, []byte("null")) {
		*g = nil
		return nil
	}
	if trimmed[0] == '[' {
		var many []string
		if err := json.Unmarshal(trimmed, &many); err != nil {
			return err
		}
		*g = many
		return nil
	}
	var one string
	if err := json.Unmarshal(trimmed, &one); err != nil {
		return err
	}
	*g = []string{one}
	return nil
}

// windowsHardwareJSON is the shape emitted by the batched WMI PowerShell query
// in collectPlatformHardware. It lives in a build-tag-free file so the parser
// and its tests can run cross-platform (darwin/linux CI).
type windowsHardwareJSON struct {
	BiosSerial        string           `json:"BiosSerial"`
	BiosVersion       string           `json:"BiosVersion"`
	BoardSerial       string           `json:"BoardSerial"`
	BoardManufacturer string           `json:"BoardManufacturer"`
	BoardProduct      string           `json:"BoardProduct"`
	BoardVersion      string           `json:"BoardVersion"`
	SysManufacturer   string           `json:"SysManufacturer"`
	SysModel          string           `json:"SysModel"`
	SysSKU            string           `json:"SysSKU"`
	ProductSKU        string           `json:"ProductSKU"`
	SysUUID           string           `json:"SysUUID"`
	GPUNames          gpuNameList      `json:"GPUNames"`
	MemoryModules     memoryModuleList `json:"MemoryModules"`
	PhysicalDisks     physicalDiskList `json:"PhysicalDisks"`
}

// wmiMemoryModule is one Win32_PhysicalMemory row as the batched query emits it.
// Capacity is in bytes; Speed is the configured clock (falls back to the rated
// speed in the script) and may be 0/null when firmware does not report it.
type wmiMemoryModule struct {
	Slot         string  `json:"Slot"`
	Capacity     float64 `json:"Capacity"`
	Speed        float64 `json:"Speed"`
	Manufacturer string  `json:"Manufacturer"`
	PartNumber   string  `json:"PartNumber"`
	SerialNumber string  `json:"SerialNumber"`
}

// memoryModuleList tolerates the same PowerShell 5.1 array-collapse as
// gpuNameList: a one-stick host emits "MemoryModules":{...} instead of [{...}].
type memoryModuleList []wmiMemoryModule

// UnmarshalJSON accepts a JSON array, a bare object, or null/empty.
func (m *memoryModuleList) UnmarshalJSON(data []byte) error {
	trimmed := bytes.TrimSpace(data)
	if len(trimmed) == 0 || bytes.Equal(trimmed, []byte("null")) {
		*m = nil
		return nil
	}
	if trimmed[0] == '[' {
		var many []wmiMemoryModule
		if err := json.Unmarshal(trimmed, &many); err != nil {
			return err
		}
		*m = many
		return nil
	}
	var one wmiMemoryModule
	if err := json.Unmarshal(trimmed, &one); err != nil {
		return err
	}
	*m = []wmiMemoryModule{one}
	return nil
}

// maxMemoryModules caps the list sent to the server (real boards top out at 8-16 slots).
const maxMemoryModules = 32

// toMemoryModules converts the WMI rows into the payload shape: drops empty
// slots (capacity 0), converts bytes to MB, and blanks vendor placeholders
// ("Unknown", "Undefined", "0000", ...).
func toMemoryModules(rows []wmiMemoryModule) []RAMStick {
	out := make([]RAMStick, 0, len(rows))
	for _, r := range rows {
		if r.Capacity <= 0 {
			continue
		}
		mod := RAMStick{
			Slot:         truncateCollectorString(strings.TrimSpace(r.Slot)),
			CapacityMB:   uint64(r.Capacity) / (1024 * 1024),
			Manufacturer: cleanMemoryVendorValue(r.Manufacturer),
			PartNumber:   cleanMemoryVendorValue(r.PartNumber),
			SerialNumber: cleanMemoryVendorValue(r.SerialNumber),
		}
		if mod.CapacityMB == 0 {
			continue
		}
		if r.Speed > 0 && r.Speed < 100000 {
			mod.SpeedMHz = uint32(r.Speed)
		}
		out = append(out, mod)
		if len(out) == maxMemoryModules {
			break
		}
	}
	if len(out) == 0 {
		return nil
	}
	return out
}

// cleanMemoryVendorValue trims and drops the placeholders SPD/SMBIOS report
// for unbranded or unreadable modules.
func cleanMemoryVendorValue(value string) string {
	value = cleanHardwareIdentityValue(value)
	switch strings.ToLower(value) {
	case "undefined", "0000", "00000000", "ffffffff", "manufacturer00", "modulepartnumber00", "partnum0", "serialnum0", "sernum0":
		return ""
	}
	return truncateCollectorString(value)
}

// wmiPhysicalDisk is one Win32_DiskDrive row (Size in bytes) enriched with
// MSFT_PhysicalDisk media/bus type by the batched query.
type wmiPhysicalDisk struct {
	Model        string  `json:"Model"`
	Size         float64 `json:"Size"`
	MediaType    string  `json:"MediaType"`
	BusType      string  `json:"BusType"`
	SerialNumber string  `json:"SerialNumber"`
}

// physicalDiskList tolerates the PowerShell 5.1 single-element collapse
// (one-drive PCs emit an object instead of an array).
type physicalDiskList []wmiPhysicalDisk

// UnmarshalJSON accepts a JSON array, a bare object, or null/empty.
func (d *physicalDiskList) UnmarshalJSON(data []byte) error {
	trimmed := bytes.TrimSpace(data)
	if len(trimmed) == 0 || bytes.Equal(trimmed, []byte("null")) {
		*d = nil
		return nil
	}
	if trimmed[0] == '[' {
		var many []wmiPhysicalDisk
		if err := json.Unmarshal(trimmed, &many); err != nil {
			return err
		}
		*d = many
		return nil
	}
	var one wmiPhysicalDisk
	if err := json.Unmarshal(trimmed, &one); err != nil {
		return err
	}
	*d = []wmiPhysicalDisk{one}
	return nil
}

// maxPhysicalDisks caps the list sent to the server.
const maxPhysicalDisks = 32

// toPhysicalDisks converts the WMI rows into the payload shape: drops
// zero-size entries, converts bytes to (decimal) GB the way drives are sold,
// and blanks placeholder serials.
func toPhysicalDisks(rows []wmiPhysicalDisk) []PhysicalDisk {
	out := make([]PhysicalDisk, 0, len(rows))
	for _, r := range rows {
		sizeGB := uint64(r.Size / 1e9)
		if sizeGB == 0 {
			continue
		}
		out = append(out, PhysicalDisk{
			Model:        truncateCollectorString(strings.TrimSpace(r.Model)),
			SizeGB:       sizeGB,
			MediaType:    truncateCollectorString(strings.TrimSpace(r.MediaType)),
			BusType:      truncateCollectorString(strings.TrimSpace(r.BusType)),
			SerialNumber: cleanDiskSerial(r.SerialNumber),
		})
		if len(out) == maxPhysicalDisks {
			break
		}
	}
	if len(out) == 0 {
		return nil
	}
	return out
}

// cleanDiskSerial trims the padding some controllers add, drops a trailing
// "." (NVMe serials are often reported as "0025_38B1_..._8E2C.") and blanks
// vendor placeholders.
func cleanDiskSerial(value string) string {
	value = strings.TrimSpace(value)
	value = strings.TrimSuffix(value, ".")
	return cleanMemoryVendorValue(value)
}

// windowsProductSKU prefers Win32_ComputerSystem.SystemSKUNumber and falls back
// to Win32_ComputerSystemProduct.SKUNumber when that is empty or a placeholder.
func windowsProductSKU(parsed windowsHardwareJSON) string {
	if sku := cleanProductSKU(parsed.SysSKU); sku != "" {
		return sku
	}
	return cleanProductSKU(parsed.ProductSKU)
}

// parseHardwareJSON decodes the JSON output from the batched WMI query.
// Unknown fields are ignored; missing or null fields leave the zero value.
func parseHardwareJSON(data []byte) (windowsHardwareJSON, error) {
	var result windowsHardwareJSON
	if err := json.Unmarshal(data, &result); err != nil {
		return result, err
	}
	return result, nil
}
