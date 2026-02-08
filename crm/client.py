"""Client Airtable pour les opérations CRM."""

import requests
from crm.config import AIRTABLE_API_TOKEN, AIRTABLE_BASE_ID

API_URL = "https://api.airtable.com/v0"
META_URL = "https://api.airtable.com/v0/meta"


def _headers():
    return {
        "Authorization": f"Bearer {AIRTABLE_API_TOKEN}",
        "Content-Type": "application/json",
    }


def _check(resp):
    """Lève une exception si la réponse n'est pas OK."""
    if not resp.ok:
        detail = resp.json() if resp.headers.get("content-type", "").startswith("application/json") else resp.text
        raise RuntimeError(f"Airtable API {resp.status_code}: {detail}")
    return resp.json()


# ---------------------------------------------------------------------------
# Métadonnées / création de base
# ---------------------------------------------------------------------------

def list_bases():
    """Liste les bases accessibles avec le token."""
    resp = requests.get(f"{META_URL}/bases", headers=_headers())
    return _check(resp).get("bases", [])


def get_base_tables(base_id=None):
    """Retourne les tables d'une base."""
    bid = base_id or AIRTABLE_BASE_ID
    resp = requests.get(f"{META_URL}/bases/{bid}/tables", headers=_headers())
    return _check(resp).get("tables", [])


def create_table(table_name, fields, description="", base_id=None):
    """Crée une table dans la base Airtable.

    Args:
        table_name: Nom de la table
        fields: Liste de dicts décrivant les champs (format API Airtable)
        description: Description de la table
        base_id: ID de la base (utilise AIRTABLE_BASE_ID par défaut)
    """
    bid = base_id or AIRTABLE_BASE_ID
    payload = {
        "name": table_name,
        "fields": fields,
    }
    if description:
        payload["description"] = description
    resp = requests.post(
        f"{META_URL}/bases/{bid}/tables",
        headers=_headers(),
        json=payload,
    )
    return _check(resp)


# ---------------------------------------------------------------------------
# CRUD sur les enregistrements
# ---------------------------------------------------------------------------

def list_records(table_name, base_id=None, formula=None, sort=None, max_records=None):
    """Liste les enregistrements d'une table.

    Args:
        table_name: Nom de la table
        formula: Formule de filtre Airtable (ex: "{Statut}='Client'")
        sort: Liste de dicts [{"field": "Nom", "direction": "asc"}]
        max_records: Nombre max d'enregistrements à retourner
    """
    bid = base_id or AIRTABLE_BASE_ID
    params = {}
    if formula:
        params["filterByFormula"] = formula
    if sort:
        for i, s in enumerate(sort):
            params[f"sort[{i}][field]"] = s["field"]
            params[f"sort[{i}][direction]"] = s.get("direction", "asc")
    if max_records:
        params["maxRecords"] = max_records

    all_records = []
    offset = None
    while True:
        if offset:
            params["offset"] = offset
        resp = requests.get(
            f"{API_URL}/{bid}/{table_name}",
            headers=_headers(),
            params=params,
        )
        data = _check(resp)
        all_records.extend(data.get("records", []))
        offset = data.get("offset")
        if not offset:
            break
    return all_records


def get_record(table_name, record_id, base_id=None):
    """Récupère un enregistrement par son ID."""
    bid = base_id or AIRTABLE_BASE_ID
    resp = requests.get(
        f"{API_URL}/{bid}/{table_name}/{record_id}",
        headers=_headers(),
    )
    return _check(resp)


def create_record(table_name, fields, base_id=None):
    """Crée un enregistrement dans une table.

    Args:
        table_name: Nom de la table
        fields: Dict des champs (ex: {"Nom": "Acme", "Ville": "Paris"})
    """
    bid = base_id or AIRTABLE_BASE_ID
    resp = requests.post(
        f"{API_URL}/{bid}/{table_name}",
        headers=_headers(),
        json={"fields": fields},
    )
    return _check(resp)


def create_records(table_name, records_fields, base_id=None):
    """Crée plusieurs enregistrements (max 10 par appel API).

    Args:
        table_name: Nom de la table
        records_fields: Liste de dicts de champs
    """
    bid = base_id or AIRTABLE_BASE_ID
    created = []
    # Airtable limite à 10 records par requête
    for i in range(0, len(records_fields), 10):
        batch = records_fields[i : i + 10]
        payload = {"records": [{"fields": f} for f in batch]}
        resp = requests.post(
            f"{API_URL}/{bid}/{table_name}",
            headers=_headers(),
            json=payload,
        )
        data = _check(resp)
        created.extend(data.get("records", []))
    return created


def update_record(table_name, record_id, fields, base_id=None):
    """Met à jour un enregistrement (merge partiel)."""
    bid = base_id or AIRTABLE_BASE_ID
    resp = requests.patch(
        f"{API_URL}/{bid}/{table_name}/{record_id}",
        headers=_headers(),
        json={"fields": fields},
    )
    return _check(resp)


def delete_record(table_name, record_id, base_id=None):
    """Supprime un enregistrement."""
    bid = base_id or AIRTABLE_BASE_ID
    resp = requests.delete(
        f"{API_URL}/{bid}/{table_name}/{record_id}",
        headers=_headers(),
    )
    return _check(resp)


def delete_records(table_name, record_ids, base_id=None):
    """Supprime plusieurs enregistrements (max 10 par appel)."""
    bid = base_id or AIRTABLE_BASE_ID
    deleted = []
    for i in range(0, len(record_ids), 10):
        batch = record_ids[i : i + 10]
        params = [("records[]", rid) for rid in batch]
        resp = requests.delete(
            f"{API_URL}/{bid}/{table_name}",
            headers=_headers(),
            params=params,
        )
        data = _check(resp)
        deleted.extend(data.get("records", []))
    return deleted
