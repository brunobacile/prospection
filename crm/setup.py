"""Initialisation de la base CRM dans Airtable.

Crée les tables définies dans schema.py avec tous leurs champs.
Gère les liens entre tables (multipleRecordLinks) en résolvant
les IDs de tables après création.
"""

from crm.config import validate_config
from crm.client import create_table, get_base_tables
from crm.schema import TABLES


def _resolve_linked_table_ids(table_id_map, fields):
    """Remplace les placeholders __TableName__ par les vrais IDs Airtable."""
    resolved = []
    for field in fields:
        f = dict(field)
        if f.get("type") == "multipleRecordLinks" and "options" in f:
            opts = dict(f["options"])
            linked = opts.get("linkedTableId", "")
            if linked.startswith("__") and linked.endswith("__"):
                table_name = linked[2:-2]
                if table_name in table_id_map:
                    opts["linkedTableId"] = table_id_map[table_name]
                else:
                    raise ValueError(
                        f"Table liée '{table_name}' non trouvée. "
                        f"Tables disponibles : {list(table_id_map.keys())}"
                    )
            f["options"] = opts
        resolved.append(f)
    return resolved


def get_existing_tables():
    """Retourne un dict {nom_table: id_table} des tables existantes."""
    tables = get_base_tables()
    return {t["name"]: t["id"] for t in tables}


def setup_crm(dry_run=False):
    """Crée toutes les tables CRM dans Airtable.

    Procédure en 2 passes :
    1. Crée les tables sans les champs de type lien (multipleRecordLinks)
    2. Les liens sont créés avec les champs lors de la création car
       on crée les tables dans l'ordre pour que les IDs soient disponibles.

    Args:
        dry_run: Si True, affiche ce qui serait créé sans rien faire.

    Returns:
        Dict {nom_table: id_table} des tables créées.
    """
    validate_config()

    existing = get_existing_tables()
    table_id_map = dict(existing)
    created = {}

    # Ordre de création : Entreprises d'abord (pas de dépendances),
    # puis Contacts, Affaires, Activités
    order = ["Entreprises", "Contacts", "Affaires", "Activités"]

    for table_name in order:
        if table_name not in TABLES:
            continue

        if table_name in existing:
            print(f"  Table '{table_name}' existe déjà (id={existing[table_name]}), ignorée.")
            continue

        table_def = TABLES[table_name]
        fields = _resolve_linked_table_ids(table_id_map, table_def["fields"])

        if dry_run:
            print(f"  [DRY RUN] Créerait la table '{table_name}' avec {len(fields)} champs")
            continue

        print(f"  Création de la table '{table_name}'...")
        result = create_table(
            table_name=table_name,
            fields=fields,
            description=table_def.get("description", ""),
        )
        table_id = result["id"]
        table_id_map[table_name] = table_id
        created[table_name] = table_id
        print(f"  Table '{table_name}' créée (id={table_id})")

    return created
