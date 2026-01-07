# Odoo FABDIS Export - Next.js 14

Application Next.js 14 qui se connecte à Odoo 17 Online via JSON-RPC pour générer un export FABDIS (format 01_COMMERCE).

## Fonctionnalités

- ✅ Authentification Odoo via JSON-RPC
- ✅ Récupération des produits avec filtres (actifs, vendables)
- ✅ Résolution des attributs produits (variants)
- ✅ Mapping automatique vers le format FABDIS
- ✅ Export Excel multi-feuilles (01_COMMERCE + 02_LOGISTIQUE)
- ✅ Support des filtres par préfixe de référence
- ✅ Normalisation des valeurs booléennes (Oui → O, Non → N)

## Installation

1. Cloner le projet et installer les dépendances :
```bash
npm install
```

2. Configurer les variables d'environnement :
```bash
cp .env.example .env.local
```

3. Remplir les variables dans `.env.local` :
```
ODOO_URL=https://votre-instance.odoo.com
ODOO_DB=nom_base_de_donnees
ODOO_USERNAME=votre.email@entreprise.com
ODOO_PASSWORD=votre_mot_de_passe
```

4. Lancer le serveur de développement :
```bash
npm run dev
```

## Utilisation

### Endpoint API

**GET** `/api/fabdis/export`

### Paramètres optionnels

- `q` : Préfixe de recherche pour filtrer les références produits (ex: `?q=DAL`)
- `limit` : Nombre maximum de produits à exporter (défaut: 1000, ex: `?limit=200`)

### Exemples

```bash
# Export tous les produits actifs et vendables
curl http://localhost:3000/api/fabdis/export -o export.xlsx

# Export des produits commençant par "DAL"
curl "http://localhost:3000/api/fabdis/export?q=DAL" -o export_dal.xlsx

# Export limité à 100 produits
curl "http://localhost:3000/api/fabdis/export?limit=100" -o export_limit.xlsx
```

### Navigation web

Ouvrir dans le navigateur :
- http://localhost:3000/api/fabdis/export

Le classeur Excel (format `.xlsx`) est automatiquement téléchargé avec deux feuilles.

### Mode aperçu JSON

Pour obtenir la structure tabulaire en JSON (utilisé par l’interface de prévisualisation), ajouter `format=json` :

```
curl "http://localhost:3000/api/fabdis/export?format=json"
```

## Format FABDIS 01_COMMERCE

### Colonnes de base

| Colonne | Description | Valeur |
|---------|-------------|--------|
| FABRICANT | Fabricant | DELILED |
| MARQUE | Marque | DELILED |
| REFCIALE | Référence commerciale | default_code |
| REFARTICLE | Référence article | default_code |
| GTIN13 | Code-barres EAN13 | barcode |
| LIBELLE80 | Libellé produit (max 80 car.) | name |
| TARIF | Prix de vente | list_price |
| DEV | Devise | EUR |
| TVA | Taux de TVA | 20 |
| UB | Unité de base | PCE |

### Colonnes dynamiques (attributs)

Les attributs Odoo sont mappés automatiquement selon la configuration :

| Attribut Odoo | Colonne FABDIS |
|---------------|----------------|
| Puissance | PUISSANCE_W |
| Flux lumineux | FLUX_LM |
| Température de couleur | CCT_K |
| Indice IP | IP |
| IRC | IRC |
| Angle | ANGLE_DEG |
| Dimmable | DIMMABLE |

## Tableau 02_LOGISTIQUE

Le classeur Excel inclut également la feuille `02_LOGISTIQUE` pour décrire les informations logistiques nécessaires au standard FABDIS.

| Colonne | Description |
|---------|-------------|
| MARQUE | Marque commerciale (par défaut DELILED) |
| REFCIALE | Référence commerciale |
| QC / QCT | Quantité par conditionnement et unité (défaut: 1 PCE) |
| GTIN14 | Code logistique (EAN13 complété d'un 0 si besoin) |
| HAUT / HAUTU | Hauteur en mm |
| LARG / LARGU | Largeur en mm |
| PROF / PROFU | Profondeur en mm |
| POIDS / POIDSU | Poids en kilogramme |
| VOL / VOLU | Volume en m³ |

Les mesures proviennent directement des champs dimensionnels du produit Odoo (`product_height`, `product_width`, `product_length`, `weight`, `volume`). Si ces champs ne sont pas présents dans votre modèle, les colonnes correspondantes restent vides. Les unités sont fixées à MM (dimensions), KGM (poids) et MTQ (volume).

## Architecture

```
app/
  api/
    fabdis/
      export/
        route.ts         # Endpoint principal de l'export
lib/
  odoo-client.ts         # Client JSON-RPC pour Odoo
  fabdis-mapper.ts       # Mapping, génération CSV/Excel
.env.example             # Template des variables d'environnement
```

## Extension du mapping

Pour ajouter de nouveaux attributs, modifier `lib/fabdis-mapper.ts` :

```typescript
export const ATTRIBUTE_MAPPING: Record<string, string> = {
  'Puissance': 'PUISSANCE_W',
  'Votre Attribut': 'VOTRE_COLONNE',
  // ... autres mappings
};
```

## Formats FABDIS supplémentaires (bonus)

### 00_CARTOUCHE

Pour implémenter le format 00_CARTOUCHE :
1. Créer un nouveau mapper dans `lib/fabdis-cartouche-mapper.ts`
2. Définir les colonnes : FABRICANT, MARQUE, DATECREATION, etc.
3. Créer une route `/api/fabdis/cartouche`

### 03_CARACTERISTIQUE

Pour implémenter le format 03_CARACTERISTIQUE :
1. Créer `lib/fabdis-caracteristique-mapper.ts`
2. Mapper chaque attribut vers une ligne distincte
3. Colonnes : REFCIALE, CODCARAC, VALCARAC, UNITE
4. Créer une route `/api/fabdis/caracteristique`

## Troubleshooting

### Erreur d'authentification
- Vérifier les variables ODOO_URL, ODOO_DB, ODOO_USERNAME, ODOO_PASSWORD
- S'assurer que l'utilisateur a les droits d'accès en lecture sur les produits

### Pas de produits trouvés
- Vérifier que les produits sont actifs (`active = true`)
- Vérifier que les produits sont vendables (`sale_ok = true`)
- Ajuster les filtres de recherche

### Attributs manquants
- Vérifier que les variantes produits ont bien des attributs assignés
- Ajouter les mappings nécessaires dans `ATTRIBUTE_MAPPING`

## Support

Pour toute question ou problème, consulter la documentation Odoo ou ouvrir une issue.
