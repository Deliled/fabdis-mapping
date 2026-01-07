import { type NextRequest, NextResponse } from "next/server"
import { authenticateOdoo, fetchOdooProducts, resolveProductAttributes } from "@/lib/odoo-client"
import {
  FABDIS_LOGISTICS_COLUMNS,
  mapProductToFabdis,
  mapProductToFabdisLogistics,
  buildFabdisWorkbook,
  getFabdisCommerceColumns,
  type FabdisProduct,
  type FabdisLogisticsProduct,
  type FabdisTable,
} from "@/lib/fabdis-mapper"

/**
 * GET /api/fabdis/export
 *
 * Generates a FABDIS workbook (Excel or JSON preview) from Odoo products
 *
 * Query Parameters:
 * - prefix: Optional search prefix for product reference (e.g., "DAL")
 *
 * Environment Variables Required:
 * - ODOO_URL: Odoo instance URL (e.g., https://yourcompany.odoo.com)
 * - ODOO_DB: Odoo database name
 * - ODOO_USERNAME: Odoo username/email
 * - ODOO_PASSWORD: Odoo password or API key
 */
export async function GET(request: NextRequest) {
  try {
    // Get query parameters
    const { searchParams } = new URL(request.url)
    const searchPrefix = searchParams.get("prefix") || undefined
    const format = searchParams.get("format")?.toLowerCase()

    // Validate environment variables
    const odooUrl = process.env.ODOO_URL
    const odooDb = process.env.ODOO_DB
    const odooUsername = process.env.ODOO_USERNAME
    const odooPassword = process.env.ODOO_PASSWORD

    if (!odooUrl || !odooDb || !odooUsername || !odooPassword) {
      return NextResponse.json(
        {
          error: "Missing Odoo configuration",
          details: "Please set ODOO_URL, ODOO_DB, ODOO_USERNAME, and ODOO_PASSWORD environment variables",
        },
        { status: 500 },
      )
    }

    const config = {
      url: odooUrl,
      db: odooDb,
      username: odooUsername,
      password: odooPassword,
    }

    console.log("[v0] Authenticating with Odoo...")

    // Step 1: Authenticate
    const uid = await authenticateOdoo(config)
    console.log("[v0] Authenticated successfully with UID:", uid)

    // Step 2: Fetch products
    console.log("[v0] Fetching products with filters:", { searchPrefix })
    const products = await fetchOdooProducts(config, uid, {
      searchPrefix,
    })
    console.log("[v0] Retrieved", products.length, "products")

    if (products.length === 0) {
      return NextResponse.json(
        {
          error: "No products found",
          details: "No products match the specified criteria",
        },
        { status: 404 },
      )
    }

    // Step 3: Collect all unique attribute IDs
    const allAttributeIds = new Set<number>()
    products.forEach((product) => {
      if (product.product_template_attribute_value_ids) {
        product.product_template_attribute_value_ids.forEach((id: number) => allAttributeIds.add(id))
      }
    })

    console.log("[v0] Resolving", allAttributeIds.size, "unique attributes...")

    // Step 4: Resolve attributes
    const attributesMap = await resolveProductAttributes(config, uid, Array.from(allAttributeIds))
    console.log("[v0] Resolved", attributesMap.size, "attributes")

    // Step 5: Map products to FABDIS format
    const fabdisProducts: FabdisProduct[] = products.map((product) => mapProductToFabdis(product, attributesMap))
    const logisticsProducts: FabdisLogisticsProduct[] = products.map((product) => mapProductToFabdisLogistics(product))

    const tables: FabdisTable[] = []

    if (fabdisProducts.length > 0) {
      tables.push({
        label: "01_COMMERCE",
        columns: getFabdisCommerceColumns(fabdisProducts),
        rows: fabdisProducts,
      })
    }

    if (logisticsProducts.length > 0) {
      tables.push({
        label: "02_LOGISTIQUE",
        columns: [...FABDIS_LOGISTICS_COLUMNS],
        rows: logisticsProducts,
      })
    }

    if (format === "json") {
      return NextResponse.json({
        tables: tables.map((table) => ({
          label: table.label,
          columns: table.columns,
          products: table.rows,
        })),
        totalCount: fabdisProducts.length,
      })
    }

    if (tables.length === 0) {
      return NextResponse.json(
        {
          error: "No data",
          details: "No rows available to export",
        },
        { status: 404 },
      )
    }

    // Step 6: Generate Excel workbook
    const workbook = buildFabdisWorkbook(tables)

    // Step 7: Return Excel file
    const filename = `fabdis_export_${new Date().toISOString().split("T")[0]}.xlsx`

    return new NextResponse(workbook, {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-cache",
      },
    })
  } catch (error) {
    console.error("[v0] FABDIS export error:", error)

    return NextResponse.json(
      {
        error: "Export failed",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
