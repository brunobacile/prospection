"""Définition du schéma CRM pour Airtable.

Définit les tables et champs de la base CRM :
- Entreprises (Companies)
- Contacts
- Affaires (Deals)
- Activités (Activities)
"""

# Chaque table est définie avec ses champs Airtable.
# Les types supportés : https://airtable.com/developers/web/api/field-model

TABLES = {
    "Entreprises": {
        "description": "Fiches entreprises / sociétés",
        "fields": [
            {"name": "Nom", "type": "singleLineText", "description": "Raison sociale"},
            {"name": "Secteur", "type": "singleLineText", "description": "Secteur d'activité"},
            {"name": "Site web", "type": "url"},
            {"name": "Téléphone", "type": "phoneNumber"},
            {"name": "Email", "type": "email"},
            {"name": "Adresse", "type": "multilineText"},
            {"name": "Ville", "type": "singleLineText"},
            {"name": "Code postal", "type": "singleLineText"},
            {"name": "Pays", "type": "singleLineText"},
            {
                "name": "Taille",
                "type": "singleSelect",
                "options": {
                    "choices": [
                        {"name": "1-10"},
                        {"name": "11-50"},
                        {"name": "51-200"},
                        {"name": "201-500"},
                        {"name": "500+"},
                    ]
                },
            },
            {
                "name": "Statut",
                "type": "singleSelect",
                "options": {
                    "choices": [
                        {"name": "Prospect"},
                        {"name": "Client"},
                        {"name": "Partenaire"},
                        {"name": "Inactif"},
                    ]
                },
            },
            {"name": "Notes", "type": "multilineText"},
            {"name": "CA estimé", "type": "currency", "options": {"precision": 2, "symbol": "€"}},
        ],
    },
    "Contacts": {
        "description": "Personnes physiques liées aux entreprises",
        "fields": [
            {"name": "Prénom", "type": "singleLineText"},
            {"name": "Nom", "type": "singleLineText"},
            {"name": "Email", "type": "email"},
            {"name": "Téléphone", "type": "phoneNumber"},
            {"name": "Poste", "type": "singleLineText", "description": "Fonction / titre"},
            {"name": "LinkedIn", "type": "url"},
            {
                "name": "Entreprise",
                "type": "multipleRecordLinks",
                "options": {"linkedTableId": "__Entreprises__"},
            },
            {
                "name": "Source",
                "type": "singleSelect",
                "options": {
                    "choices": [
                        {"name": "LinkedIn"},
                        {"name": "Site web"},
                        {"name": "Salon"},
                        {"name": "Recommandation"},
                        {"name": "Cold email"},
                        {"name": "Autre"},
                    ]
                },
            },
            {
                "name": "Statut",
                "type": "singleSelect",
                "options": {
                    "choices": [
                        {"name": "Nouveau"},
                        {"name": "Contacté"},
                        {"name": "Qualifié"},
                        {"name": "Non intéressé"},
                    ]
                },
            },
            {"name": "Notes", "type": "multilineText"},
            {"name": "Dernier contact", "type": "date", "options": {"dateFormat": {"name": "european"}}},
        ],
    },
    "Affaires": {
        "description": "Opportunités commerciales / pipeline de vente",
        "fields": [
            {"name": "Titre", "type": "singleLineText", "description": "Nom de l'affaire"},
            {"name": "Montant", "type": "currency", "options": {"precision": 2, "symbol": "€"}},
            {
                "name": "Étape",
                "type": "singleSelect",
                "options": {
                    "choices": [
                        {"name": "Prospection"},
                        {"name": "Qualification"},
                        {"name": "Proposition"},
                        {"name": "Négociation"},
                        {"name": "Gagné"},
                        {"name": "Perdu"},
                    ]
                },
            },
            {
                "name": "Probabilité",
                "type": "percent",
                "options": {"precision": 0},
            },
            {
                "name": "Contact",
                "type": "multipleRecordLinks",
                "options": {"linkedTableId": "__Contacts__"},
            },
            {
                "name": "Entreprise",
                "type": "multipleRecordLinks",
                "options": {"linkedTableId": "__Entreprises__"},
            },
            {"name": "Date de création", "type": "date", "options": {"dateFormat": {"name": "european"}}},
            {"name": "Date de clôture prévue", "type": "date", "options": {"dateFormat": {"name": "european"}}},
            {"name": "Notes", "type": "multilineText"},
        ],
    },
    "Activités": {
        "description": "Historique des interactions (appels, emails, réunions...)",
        "fields": [
            {"name": "Sujet", "type": "singleLineText"},
            {
                "name": "Type",
                "type": "singleSelect",
                "options": {
                    "choices": [
                        {"name": "Appel"},
                        {"name": "Email"},
                        {"name": "Réunion"},
                        {"name": "Note"},
                        {"name": "Tâche"},
                    ]
                },
            },
            {"name": "Date", "type": "date", "options": {"dateFormat": {"name": "european"}}},
            {
                "name": "Contact",
                "type": "multipleRecordLinks",
                "options": {"linkedTableId": "__Contacts__"},
            },
            {
                "name": "Affaire",
                "type": "multipleRecordLinks",
                "options": {"linkedTableId": "__Affaires__"},
            },
            {"name": "Description", "type": "multilineText"},
            {"name": "Fait", "type": "checkbox", "options": {"icon": "check"}},
        ],
    },
}
