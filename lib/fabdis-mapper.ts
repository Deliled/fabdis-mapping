import * as XLSX from "xlsx"

export const FABDIS_COLUMNS = [
  "FABRICANT",
  "MARQUE",
  "GAMME",
  "REFCIALE",
  "REFARTICLE",
  "REFINFOR",
  "GTIN13",
  "LIBELLE30",
  "LIBELLE80",
  "LIBELLE240",
  "DATETARIF",
  "TARIF",
  "TARIFD",
  "DEV",
  "TVA",
  "QT",
  "UB",
  "QMC",
  "MUL",
  "QMV",
  "QMVT",
  "ST",
  "DELAI",
  "EDI",
  "DUG",
  "STA",
  "DATESTA",
  "REFANT",
  "DATEREC",
  "REFE",
  "REFNEW",
  "REFOLD",
  "D3E",
  "D3EC",
  "D3EV",
  "D3EU",
  "DOUANE",
  "ROHS",
  "HAUTP",
  "HAUTPU",
  "LARGP",
  "LARGPU",
  "PROFP",
  "PROFPU",
  "POIDSP",
  "POIDSPU",
  "DIAM",
  "DIAMU",
  "SECT",
  "SECTU",
  "VP",
  "VPU",
  "MKT1",
  "MKT1L",
  "MKT2",
  "MKT2L",
  "MKT3",
  "MKT3L",
  "MKT4",
  "MKT4L",
  "MKT5",
  "MKT5L",
  "FAM1",
  "FAM1L",
  "FAM2",
  "FAM2L",
  "FAM3",
  "FAM3L",
  "DLSR",
  "MADE",
] as const

export const FABDIS_LOGISTICS_COLUMNS = [
  "MARQUE",
  "REFCIALE",
  "QC",
  "QCT",
  "GTIN14",
  "HAUT",
  "HAUTU",
  "LARG",
  "LARGU",
  "PROF",
  "PROFU",
  "POIDS",
  "POIDSU",
  "VOL",
  "VOLU",
] as const

/**
 * Mapping configuration: Odoo field/attribute → FABDIS column
 */
export interface ColumnMapping {
  column: string
  odooField?: string
  attributeName?: string
  defaultValue?: string
  transform?: (value: any) => string
}

export const DEFAULT_COLUMN_MAPPINGS: ColumnMapping[] = [
  { column: "FABRICANT", defaultValue: "DELILED" },
  { column: "MARQUE", defaultValue: "DELILED" },
  { column: "GAMME", defaultValue: "" },
  { column: "REFCIALE", odooField: "default_code" },
  { column: "REFARTICLE", odooField: "default_code" },
  { column: "REFINFOR", defaultValue: "" },
  { column: "GTIN13", odooField: "barcode" },
  {
    column: "LIBELLE30",
    odooField: "name",
    transform: (val) => (val ? String(val).substring(0, 30) : ""),
  },
  {
    column: "LIBELLE80",
    odooField: "name",
    transform: (val) => (val ? String(val).substring(0, 80) : ""),
  },
  {
    column: "LIBELLE240",
    odooField: "name",
    transform: (val) => (val ? String(val).substring(0, 240) : ""),
  },
  {
    column: "DATETARIF",
    transform: () => new Date().toISOString().split("T")[0].replace(/-/g, ""),
  },
  {
    column: "TARIF",
    odooField: "list_price",
    transform: (val) => (val ? Number(val).toFixed(2) : "0.00"),
  },
  {
    column: "TARIFD",
    odooField: "standard_price",
    transform: (val) => (val ? Number(val).toFixed(2) : "0.00"),
  },
  { column: "DEV", defaultValue: "EUR" },
  { column: "TVA", defaultValue: "20" },
  { column: "QT", defaultValue: "1" },
  { column: "UB", defaultValue: "PCE" },
  { column: "QMC", defaultValue: "" },
  { column: "MUL", defaultValue: "1" },
  { column: "QMV", defaultValue: "" },
  { column: "QMVT", defaultValue: "" },
  { column: "ST", odooField: "qty_available", transform: (val) => (val ? String(Math.floor(val)) : "0") },
  { column: "DELAI", defaultValue: "" },
  { column: "EDI", defaultValue: "" },
  { column: "DUG", defaultValue: "" },
  { column: "STA", defaultValue: "" },
  { column: "DATESTA", defaultValue: "" },
  { column: "REFANT", defaultValue: "" },
  { column: "DATEREC", defaultValue: "" },
  { column: "REFE", defaultValue: "" },
  { column: "REFNEW", defaultValue: "" },
  { column: "REFOLD", defaultValue: "" },
  { column: "D3E", defaultValue: "" },
  { column: "D3EC", defaultValue: "" },
  { column: "D3EV", defaultValue: "" },
  { column: "D3EU", defaultValue: "" },
  { column: "DOUANE", defaultValue: "" },
  { column: "ROHS", defaultValue: "" },
  { column: "HAUTP", odooField: "product_height", transform: (val) => (val ? Number(val).toFixed(2) : "") },
  { column: "HAUTPU", defaultValue: "MM" },
  { column: "LARGP", odooField: "product_width", transform: (val) => (val ? Number(val).toFixed(2) : "") },
  { column: "LARGPU", defaultValue: "MM" },
  { column: "PROFP", odooField: "product_length", transform: (val) => (val ? Number(val).toFixed(2) : "") },
  { column: "PROFPU", defaultValue: "MM" },
  { column: "POIDSP", odooField: "weight", transform: (val) => (val ? Number(val).toFixed(3) : "") },
  { column: "POIDSPU", defaultValue: "KGM" },
  { column: "DIAM", defaultValue: "" },
  { column: "DIAMU", defaultValue: "" },
  { column: "SECT", defaultValue: "" },
  { column: "SECTU", defaultValue: "" },
  { column: "VP", odooField: "volume", transform: (val) => (val ? Number(val).toFixed(4) : "") },
  { column: "VPU", defaultValue: "MTQ" },
  { column: "MKT1", odooField: "categ_id", transform: (val) => (val ? String(val[1] || "") : "") },
  { column: "MKT1L", defaultValue: "" },
  { column: "MKT2", defaultValue: "" },
  { column: "MKT2L", defaultValue: "" },
  { column: "MKT3", defaultValue: "" },
  { column: "MKT3L", defaultValue: "" },
  { column: "MKT4", defaultValue: "" },
  { column: "MKT4L", defaultValue: "" },
  { column: "MKT5", defaultValue: "" },
  { column: "MKT5L", defaultValue: "" },
  { column: "FAM1", defaultValue: "" },
  { column: "FAM1L", defaultValue: "" },
  { column: "FAM2", defaultValue: "" },
  { column: "FAM2L", defaultValue: "" },
  { column: "FAM3", defaultValue: "" },
  { column: "FAM3L", defaultValue: "" },
  { column: "DLSR", defaultValue: "" },
  { column: "MADE", defaultValue: "FR" },
]

/**
 * Mapping for product attributes to custom columns
 */
export const ATTRIBUTE_MAPPING: Record<string, string> = {
  Puissance: "PUISSANCE_W",
  "Flux lumineux": "FLUX_LM",
  "Température de couleur": "CCT_K",
  "Indice IP": "IP",
  IRC: "IRC",
  Angle: "ANGLE_DEG",
  Dimmable: "DIMMABLE",
}

/**
 * Normalize boolean values for FABDIS format
 */
export function normalizeValue(value: string): string {
  const normalized = value.trim()

  // Handle boolean values
  if (normalized.toLowerCase() === "oui" || normalized.toLowerCase() === "yes") {
    return "O"
  }
  if (normalized.toLowerCase() === "non" || normalized.toLowerCase() === "no") {
    return "N"
  }

  return normalized
}

/**
 * FABDIS Product Row with all standard columns
 */
export type FabdisProduct = Record<string, string>

export type FabdisLogisticsProduct = Record<string, string>

export interface FabdisTable {
  label: string
  columns: string[]
  rows: Record<string, string>[]
}

/**
 * Convert Odoo product to FABDIS row with configurable mappings
 */
export function mapProductToFabdis(
  product: any,
  attributesMap: Map<number, { attributeName: string; value: string }>,
  columnMappings: ColumnMapping[] = DEFAULT_COLUMN_MAPPINGS,
): FabdisProduct {
  const fabdisProduct: FabdisProduct = {}

  for (const mapping of columnMappings) {
    let value = ""

    if (mapping.defaultValue !== undefined) {
      value = mapping.defaultValue
    }

    if (mapping.odooField && product[mapping.odooField] !== undefined && product[mapping.odooField] !== null) {
      value = mapping.transform ? mapping.transform(product[mapping.odooField]) : String(product[mapping.odooField])
    }

    if (mapping.transform && !mapping.odooField) {
      value = mapping.transform(product)
    }

    fabdisProduct[mapping.column] = value
  }

  if (product.product_template_attribute_value_ids) {
    for (const attrId of product.product_template_attribute_value_ids) {
      const attr = attributesMap.get(attrId)
      if (attr) {
        const fabdisColumn = ATTRIBUTE_MAPPING[attr.attributeName]
        if (fabdisColumn) {
          fabdisProduct[fabdisColumn] = normalizeValue(attr.value)
        }
      }
    }
  }

  return fabdisProduct
}

export function mapProductToFabdisLogistics(product: any): FabdisLogisticsProduct {
  return {
    MARQUE: "DELILED",
    REFCIALE: product.default_code || "",
    QC: "1",
    QCT: "PCE",
    GTIN14: formatGtin14(product.barcode),
    HAUT: formatDecimal(product.product_height, 2),
    HAUTU: "MM",
    LARG: formatDecimal(product.product_width, 2),
    LARGU: "MM",
    PROF: formatDecimal(product.product_length, 2),
    PROFU: "MM",
    POIDS: formatDecimal(product.weight, 3),
    POIDSU: "KGM",
    VOL: formatDecimal(product.volume, 4),
    VOLU: "MTQ",
  }
}

function formatDecimal(value: any, decimals: number): string {
  if (value === undefined || value === null || value === "") {
    return ""
  }

  const numberValue = Number(value)
  if (Number.isNaN(numberValue)) {
    return ""
  }

  return numberValue.toFixed(decimals)
}

function formatGtin14(barcode?: string | null): string {
  if (!barcode) {
    return ""
  }

  const digits = barcode.replace(/\D/g, "")
  if (digits.length === 14) {
    return digits
  }
  if (digits.length === 13) {
    return `0${digits}`
  }
  return digits
}

/**
 * Generate CSV from FABDIS products with all columns
 */
export function getFabdisCommerceColumns(products: FabdisProduct[]): string[] {
  const columnSet = new Set<string>()

  // Add all standard FABDIS columns first
  FABDIS_COLUMNS.forEach((col) => columnSet.add(col))

  // Add any custom attribute columns
  products.forEach((product) => {
    Object.keys(product).forEach((key) => {
      if (!FABDIS_COLUMNS.includes(key as any)) {
        columnSet.add(key)
      }
    })
  })

  return [...columnSet]
}

export function buildFabdisWorkbook(tables: FabdisTable[]): Buffer {
  const workbook = XLSX.utils.book_new()

  tables.forEach((table) => {
    if (table.columns.length === 0) {
      return
    }

    const sheetData = [table.columns, ...table.rows.map((row) => table.columns.map((col) => row[col] || ""))]
    const worksheet = XLSX.utils.aoa_to_sheet(sheetData)
    XLSX.utils.book_append_sheet(workbook, worksheet, table.label)
  })

  return XLSX.write(workbook, { type: "buffer", bookType: "xlsx" })
}
