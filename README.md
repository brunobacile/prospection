# Prospection - CRM Airtable

CRM personnalisé utilisant Airtable comme backend. Gère les entreprises, contacts, affaires et activités depuis la ligne de commande.

## Structure CRM

| Table | Description |
|-------|-------------|
| **Entreprises** | Fiches sociétés avec statut (Prospect, Client, Partenaire, Inactif) |
| **Contacts** | Personnes liées aux entreprises, avec source et statut de qualification |
| **Affaires** | Pipeline commercial (Prospection → Qualification → Proposition → Négociation → Gagné/Perdu) |
| **Activités** | Historique des interactions (appels, emails, réunions, notes, tâches) |

## Installation

```bash
pip install -r requirements.txt
```

## Configuration

1. Créez un token API Airtable sur https://airtable.com/create/tokens
   - Permissions requises : `data.records:read`, `data.records:write`, `schema.bases:read`, `schema.bases:write`
   - Accès : sélectionnez votre base (ou toutes les bases)

2. Copiez le fichier d'environnement et renseignez vos identifiants :

```bash
cp .env.example .env
# Éditez .env avec votre token et l'ID de votre base
```

L'ID de la base se trouve dans l'URL Airtable : `https://airtable.com/appXXXXXXXXXXXXXX/...`

## Utilisation

### Initialiser les tables CRM

```bash
python -m crm setup            # Crée les 4 tables dans Airtable
python -m crm setup --dry-run  # Aperçu sans rien créer
python -m crm tables           # Lister les tables existantes
```

### Entreprises

```bash
python -m crm entreprise list                        # Lister toutes
python -m crm entreprise list --statut Prospect      # Filtrer par statut
python -m crm entreprise add --nom "Acme" --ville "Paris" --statut Client
python -m crm entreprise update recXXX --fields '{"Statut":"Client"}'
python -m crm entreprise delete recXXX
```

### Contacts

```bash
python -m crm contact list
python -m crm contact add --prenom "Jean" --nom "Dupont" --email "jean@acme.fr"
python -m crm contact update recXXX --fields '{"Statut":"Qualifié"}'
```

### Affaires (pipeline)

```bash
python -m crm affaire list
python -m crm affaire list --etape Proposition
python -m crm affaire add --titre "Contrat maintenance" --montant 15000 --etape Qualification
python -m crm affaire update recXXX --fields '{"Étape":"Négociation","Montant":20000}'
```

### Activités

```bash
python -m crm activite list
python -m crm activite add --sujet "Appel découverte" --type Appel
python -m crm activite done recXXX   # Marquer comme faite
```

### Recherche globale

```bash
python -m crm search "Acme"    # Cherche dans toutes les tables
```

## Architecture

```
crm/
├── __init__.py    # Package
├── __main__.py    # Point d'entrée (python -m crm)
├── cli.py         # Interface ligne de commande (Click + Rich)
├── client.py      # Client API Airtable (CRUD)
├── config.py      # Configuration (.env)
├── schema.py      # Définition des tables et champs CRM
└── setup.py       # Initialisation de la base Airtable
```
