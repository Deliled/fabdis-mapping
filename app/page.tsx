"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Download, Search, AlertCircle, CheckCircle2, Loader2, Database, Edit2, Save, X } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"

interface FabdisProduct {
  [key: string]: string
}

interface PreviewTable {
  label: string
  columns: string[]
  products: FabdisProduct[]
}

interface PreviewData {
  tables: PreviewTable[]
  totalCount: number
}

export default function Home() {
  const [searchPrefix, setSearchPrefix] = useState("")
  const [loading, setLoading] = useState(false)
  const [previewData, setPreviewData] = useState<PreviewData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [activeTableIndex, setActiveTableIndex] = useState(0)
  const [editingProduct, setEditingProduct] = useState<{ tableIndex: number; rowIndex: number; product: FabdisProduct } | null>(
    null,
  )
  const [editedValues, setEditedValues] = useState<FabdisProduct>({})

  const fetchPreview = async () => {
    setLoading(true)
    setError(null)

    try {
      console.log("[v0] Fetching preview data...")
      const params = new URLSearchParams()
      if (searchPrefix) params.append("prefix", searchPrefix)
      params.append("format", "json")

      const response = await fetch(`/api/fabdis/export?${params}`)

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.details || errorData.error)
      }

      const data: PreviewData = await response.json()

      if (!data.tables || data.tables.length === 0) {
        throw new Error("Aucune donnée valide dans l'export")
      }

      setPreviewData({
        tables: data.tables,
        totalCount: data.totalCount,
      })
      setActiveTableIndex(0)
      setEditingProduct(null)
      setEditedValues({})
      console.log("[v0] Preview data set successfully")
    } catch (err: any) {
      console.error("[v0] Preview error:", err)
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const downloadExcel = async () => {
    try {
      console.log("[v0] Downloading Excel workbook...")
      const params = new URLSearchParams()
      if (searchPrefix) params.append("prefix", searchPrefix)

      const response = await fetch(`/api/fabdis/export?${params}`)

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.details || errorData.error)
      }

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `fabdis_export_${new Date().toISOString().split("T")[0]}.xlsx`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
      console.log("[v0] Excel file downloaded successfully")
    } catch (err: any) {
      console.error("[v0] Download error:", err)
      setError(err.message)
    }
  }

  const startEditing = (tableIndex: number, rowIndex: number, product: FabdisProduct) => {
    setEditingProduct({ tableIndex, rowIndex, product })
    setEditedValues({ ...product })
  }

  const saveEdit = () => {
    if (editingProduct && previewData) {
      const updatedTables = previewData.tables.map((table, tableIdx) => {
        if (tableIdx !== editingProduct.tableIndex) {
          return table
        }

        const updatedProducts = [...table.products]
        updatedProducts[editingProduct.rowIndex] = editedValues

        return {
          ...table,
          products: updatedProducts,
        }
      })

      setPreviewData({
        tables: updatedTables,
        totalCount: previewData.totalCount,
      })
      setEditingProduct(null)
      setEditedValues({})
    }
  }

  const cancelEdit = () => {
    setEditingProduct(null)
    setEditedValues({})
  }

  const updateEditedValue = (column: string, value: string) => {
    setEditedValues({
      ...editedValues,
      [column]: value,
    })
  }

  const handleSelectTable = (index: number) => {
    setActiveTableIndex(index)
    setEditingProduct(null)
    setEditedValues({})
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="mx-auto max-w-full px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <Database className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-semibold text-foreground">FABDIS Export</h1>
              <p className="text-sm text-muted-foreground">Odoo to FABDIS 01_COMMERCE - CAT24</p>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-full px-6 py-8">
        {/* Configuration Card */}
        <Card className="border-border bg-card p-6 mb-6">
          <h2 className="text-lg font-semibold text-foreground mb-4">Configuration</h2>
          <div className="flex flex-col md:flex-row gap-4 mb-4">
            <div className="flex-1">
              <label htmlFor="searchPrefix" className="text-sm font-medium text-muted-foreground mb-2 block">
                Préfixe de recherche (optionnel)
              </label>
              <Input
                id="searchPrefix"
                placeholder="Ex: SPOT"
                value={searchPrefix}
                onChange={(e) => setSearchPrefix(e.target.value)}
                className="bg-background border-border"
              />
            </div>
          </div>
          <Button
            onClick={fetchPreview}
            disabled={loading}
            className="w-full md:w-auto bg-primary text-primary-foreground hover:bg-primary/90"
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Chargement...
              </>
            ) : (
              <>
                <Search className="mr-2 h-4 w-4" />
                Charger tous les produits
              </>
            )}
          </Button>
        </Card>

        {/* Error Display */}
        {error && (
          <Card className="border-destructive bg-destructive/10 p-4 mb-6">
            <div className="flex gap-3">
              <AlertCircle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-destructive mb-1">Erreur</h3>
                <p className="text-sm text-destructive/90">{error}</p>
              </div>
            </div>
          </Card>
        )}

        {/* Preview Results */}
        {previewData && (
          <>
            {/* Summary Card */}
            <Card className="border-border bg-card p-6 mb-6">
              {previewData.tables.length > 0 && (
                <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
                  <div className="flex-1">
                    <h2 className="text-lg font-semibold text-foreground mb-4">Résumé du mapping</h2>
                    <div className="flex flex-wrap gap-2 mb-4">
                      {previewData.tables.map((table, index) => (
                        <Button
                          key={table.label}
                          variant={activeTableIndex === index ? "default" : "outline"}
                          onClick={() => handleSelectTable(index)}
                          className="min-w-[140px]"
                        >
                          {table.label}
                        </Button>
                      ))}
                    </div>
                    {previewData.tables[activeTableIndex] && (
                      <div className="rounded-lg border border-border/60 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className="h-5 w-5 text-primary" />
                            <p className="text-base font-semibold text-foreground">
                              {previewData.tables[activeTableIndex].label}
                            </p>
                          </div>
                          <Badge variant="secondary" className="bg-secondary/10 text-secondary border-secondary/20">
                            {previewData.tables[activeTableIndex].products.length} lignes
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mt-3">
                          Colonnes ({previewData.tables[activeTableIndex].columns.length})
                        </p>
                        <div className="mt-2 flex flex-wrap gap-2 max-h-32 overflow-y-auto">
                          {previewData.tables[activeTableIndex].columns.map((col) => (
                            <Badge
                              key={`${previewData.tables[activeTableIndex].label}-${col}`}
                              variant="outline"
                              className="text-foreground border-border/60"
                            >
                              {col}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  <Button onClick={downloadExcel} className="bg-primary text-primary-foreground hover:bg-primary/90">
                    <Download className="mr-2 h-4 w-4" />
                    Télécharger Excel
                  </Button>
                </div>
              )}
            </Card>

            {/* Data Table */}
            {previewData.tables[activeTableIndex] && (
              <Card className="border-border bg-card p-6 mb-6 last:mb-0">
                <h2 className="text-lg font-semibold text-foreground mb-4">
                  Aperçu des données - {previewData.tables[activeTableIndex].label} (
                  {previewData.tables[activeTableIndex].products.length} lignes)
                </h2>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-border hover:bg-muted/50">
                        <TableHead className="text-muted-foreground font-semibold sticky left-0 bg-card z-10">
                          Actions
                        </TableHead>
                        {previewData.tables[activeTableIndex].columns.map((col) => (
                          <TableHead
                            key={`${previewData.tables[activeTableIndex].label}-${col}`}
                            className="text-muted-foreground font-semibold whitespace-nowrap"
                          >
                            {col}
                          </TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {previewData.tables[activeTableIndex].products.map((product, rowIndex) => (
                        <TableRow
                          key={`${previewData.tables[activeTableIndex].label}-${rowIndex}`}
                          className="border-border hover:bg-muted/50"
                        >
                          <TableCell className="sticky left-0 bg-card z-10">
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => startEditing(activeTableIndex, rowIndex, product)}
                                  className="h-8 w-8 p-0"
                                >
                                  <Edit2 className="h-4 w-4" />
                                </Button>
                              </DialogTrigger>
                              <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                                <DialogHeader>
                                  <DialogTitle>
                                    Modifier {previewData.tables[activeTableIndex].label} · {product.REFCIALE || "Ligne"}
                                  </DialogTitle>
                                </DialogHeader>
                                <div className="grid gap-4 py-4">
                                  {previewData.tables[activeTableIndex].columns.map((col) => (
                                    <div
                                      key={`${previewData.tables[activeTableIndex].label}-edit-${col}`}
                                      className="grid grid-cols-4 items-center gap-4"
                                    >
                                      <Label
                                        htmlFor={`edit-${previewData.tables[activeTableIndex].label}-${col}`}
                                        className="text-right font-mono text-xs"
                                      >
                                        {col}
                                      </Label>
                                      <Input
                                        id={`edit-${previewData.tables[activeTableIndex].label}-${col}`}
                                        value={
                                          editingProduct &&
                                          editingProduct.tableIndex === activeTableIndex &&
                                          editingProduct.rowIndex === rowIndex
                                            ? editedValues[col] || ""
                                            : product[col] || ""
                                        }
                                        onChange={(e) => updateEditedValue(col, e.target.value)}
                                        className="col-span-3"
                                      />
                                    </div>
                                  ))}
                                </div>
                                <div className="flex justify-end gap-2">
                                  <Button variant="outline" onClick={cancelEdit}>
                                    <X className="mr-2 h-4 w-4" />
                                    Annuler
                                  </Button>
                                  <Button onClick={saveEdit} className="bg-primary">
                                    <Save className="mr-2 h-4 w-4" />
                                    Enregistrer
                                  </Button>
                                </div>
                              </DialogContent>
                            </Dialog>
                          </TableCell>
                          {previewData.tables[activeTableIndex].columns.map((col) => (
                            <TableCell
                              key={`${previewData.tables[activeTableIndex].label}-${rowIndex}-${col}`}
                              className="text-foreground font-mono text-xs whitespace-nowrap"
                            >
                              {product[col] || "-"}
                            </TableCell>
                          ))}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </Card>
            )}
          </>
        )}

        {/* Empty State */}
        {!previewData && !loading && !error && (
          <Card className="border-border bg-card p-12 text-center">
            <div className="flex flex-col items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
                <Database className="h-8 w-8 text-muted-foreground" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-foreground mb-2">Aucune donnée prévisualisée</h3>
                <p className="text-muted-foreground">
                  Cliquez sur &ldquo;Charger tous les produits&rdquo; pour voir les données FABDIS.
                </p>
              </div>
            </div>
          </Card>
        )}
      </main>
    </div>
  )
}
