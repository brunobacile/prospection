"""Configuration du CRM Airtable."""

import os
from dotenv import load_dotenv

load_dotenv()

AIRTABLE_API_TOKEN = os.getenv("AIRTABLE_API_TOKEN", "")
AIRTABLE_BASE_ID = os.getenv("AIRTABLE_BASE_ID", "")


def validate_config():
    """Vérifie que la configuration minimale est présente."""
    if not AIRTABLE_API_TOKEN:
        raise ValueError(
            "AIRTABLE_API_TOKEN manquant. "
            "Copiez .env.example en .env et renseignez votre token.\n"
            "Créez un token ici : https://airtable.com/create/tokens"
        )
    if not AIRTABLE_BASE_ID:
        raise ValueError(
            "AIRTABLE_BASE_ID manquant. "
            "Renseignez l'ID de votre base Airtable dans .env.\n"
            "L'ID se trouve dans l'URL : https://airtable.com/appXXXXXXXXXXXXXX"
        )
