interface OdooConfig {
  url: string
  db: string
  username: string
  password: string
}

interface OdooAuthResult {
  uid: number
}

interface OdooSearchReadResult {
  records: any[]
}

/**
 * Authenticate with Odoo and return user ID
 */
export async function authenticateOdoo(config: OdooConfig): Promise<number> {
  const response = await fetch(`${config.url}/jsonrpc`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      method: "call",
      params: {
        service: "common",
        method: "login",
        args: [config.db, config.username, config.password],
      },
      id: Math.floor(Math.random() * 1000000),
    }),
  })

  if (!response.ok) {
    throw new Error(`Odoo authentication failed: ${response.statusText}`)
  }

  const data = await response.json()

  if (data.error) {
    throw new Error(`Odoo error: ${data.error.data.message}`)
  }

  if (!data.result) {
    throw new Error("Authentication failed: Invalid credentials")
  }

  return data.result
}

/**
 * Execute a generic Odoo RPC call
 */
export async function executeOdooCall(
  config: OdooConfig,
  uid: number,
  model: string,
  method: string,
  args: any[] = [],
  kwargs: Record<string, any> = {},
): Promise<any> {
  const response = await fetch(`${config.url}/jsonrpc`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      method: "call",
      params: {
        service: "object",
        method: "execute_kw",
        args: [config.db, uid, config.password, model, method, args, kwargs],
      },
      id: Math.floor(Math.random() * 1000000),
    }),
  })

  if (!response.ok) {
    throw new Error(`Odoo call failed: ${response.statusText}`)
  }

  const data = await response.json()

  if (data.error) {
    throw new Error(`Odoo error: ${data.error.data.message}`)
  }

  return data.result
}

/**
 * Search and read products from Odoo
 */
export async function fetchOdooProducts(
  config: OdooConfig,
  uid: number,
  options: {
    searchPrefix?: string
    limit?: number
  } = {},
): Promise<any[]> {
  console.log("[v0] Fetching products with CAT24 tag filter...")

  const templateDomain: any[] = [
    ["active", "=", true],
    ["sale_ok", "=", true],
    ["product_tag_ids", "in", [10]], // CAT24 tag filter
  ]

  console.log("[v0] Searching templates with domain:", JSON.stringify(templateDomain))

  // Get template IDs that match
  const templateIds = await executeOdooCall(config, uid, "product.template", "search", [templateDomain], {
    limit: options.limit || 1000,
  })

  console.log("[v0] Found template IDs:", templateIds)

  if (templateIds.length === 0) {
    console.log("[v0] No templates found with tag id 10")
    return []
  }

  const domain: any[] = [
    ["active", "=", true],
    ["product_tmpl_id", "in", templateIds],
  ]

  // Add optional prefix filter
  if (options.searchPrefix) {
    domain.push(["default_code", "=ilike", `${options.searchPrefix}%`])
  }

  console.log("[v0] Fetching products with domain:", JSON.stringify(domain))

  // Fields to retrieve from product variants
  const productFields = [
    "name",
    "default_code",
    "barcode",
    "list_price",
    "qty_available",
    "categ_id",
    "product_tmpl_id",
    "product_template_attribute_value_ids",
  ]

  // Execute search_read on product.product
  const products = await executeOdooCall(config, uid, "product.product", "search_read", [domain], {
    fields: productFields,
    limit: options.limit || 1000,
  })

  console.log("[v0] Found products:", products.length)

  // Fetch template-level fields for logistics data
  const templateIdsFromProducts = new Set<number>()
  products.forEach((product) => {
    const templateId = Array.isArray(product.product_tmpl_id) ? product.product_tmpl_id[0] : product.product_tmpl_id
    if (typeof templateId === "number") {
      templateIdsFromProducts.add(templateId)
    }
  })

  let templateData: any[] = []
  if (templateIdsFromProducts.size > 0) {
    const templateFields = ["weight", "volume", "standard_price"]
    templateData = await executeOdooCall(
      config,
      uid,
      "product.template",
      "search_read",
      [[["id", "in", Array.from(templateIdsFromProducts)]]],
      {
        fields: templateFields,
      },
    )
  }

  const templateMap = new Map<number, any>()
  templateData.forEach((template) => {
    templateMap.set(template.id, template)
  })

  const enrichedProducts = products.map((product) => {
    const templateId = Array.isArray(product.product_tmpl_id) ? product.product_tmpl_id[0] : product.product_tmpl_id
    const templateInfo = templateMap.get(templateId) || {}

    return {
      ...product,
      standard_price: templateInfo.standard_price ?? null,
      product_height: templateInfo.product_height ?? null,
      product_width: templateInfo.product_width ?? null,
      product_length: templateInfo.product_length ?? null,
      weight: templateInfo.weight ?? null,
      volume: templateInfo.volume ?? null,
    }
  })

  return enrichedProducts
}

/**
 * Resolve product attributes by IDs
 */
export async function resolveProductAttributes(
  config: OdooConfig,
  uid: number,
  attributeValueIds: number[],
): Promise<Map<number, { attributeName: string; value: string }>> {
  if (attributeValueIds.length === 0) {
    return new Map()
  }

  const attributeValues = await executeOdooCall(
    config,
    uid,
    "product.template.attribute.value",
    "search_read",
    [[["id", "in", attributeValueIds]]],
    {
      fields: ["id", "name", "attribute_id", "product_attribute_value_id"],
    },
  )

  const attributeMap = new Map<number, { attributeName: string; value: string }>()

  for (const av of attributeValues) {
    // attribute_id is [id, name]
    const attributeName = av.attribute_id ? av.attribute_id[1] : ""
    // product_attribute_value_id is [id, name]
    const value = av.product_attribute_value_id ? av.product_attribute_value_id[1] : av.name

    attributeMap.set(av.id, {
      attributeName,
      value,
    })
  }

  return attributeMap
}
