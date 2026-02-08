"""Interface CLI pour gérer le CRM Airtable."""

import json
from datetime import date

import click
from rich.console import Console
from rich.table import Table as RichTable

from crm.config import validate_config
from crm import client
from crm.setup import setup_crm

console = Console()


@click.group()
def cli():
    """CRM Airtable - Gestion de prospection commerciale."""
    pass


# ---------------------------------------------------------------------------
# Setup
# ---------------------------------------------------------------------------

@cli.command()
@click.option("--dry-run", is_flag=True, help="Afficher les actions sans les exécuter")
def setup(dry_run):
    """Initialise les tables CRM dans Airtable."""
    console.print("[bold]Initialisation du CRM Airtable...[/bold]")
    try:
        created = setup_crm(dry_run=dry_run)
        if created:
            console.print(f"[green]{len(created)} table(s) créée(s) avec succès.[/green]")
        else:
            console.print("[yellow]Aucune nouvelle table créée (déjà existantes ou dry-run).[/yellow]")
    except Exception as e:
        console.print(f"[red]Erreur : {e}[/red]")
        raise SystemExit(1)


@cli.command()
def tables():
    """Liste les tables de la base CRM."""
    validate_config()
    tabs = client.get_base_tables()
    table = RichTable(title="Tables CRM")
    table.add_column("Nom", style="cyan")
    table.add_column("ID", style="dim")
    table.add_column("Champs", justify="right")
    for t in tabs:
        table.add_row(t["name"], t["id"], str(len(t.get("fields", []))))
    console.print(table)


# ---------------------------------------------------------------------------
# Entreprises
# ---------------------------------------------------------------------------

@cli.group()
def entreprise():
    """Gérer les entreprises."""
    pass


@entreprise.command("list")
@click.option("--statut", help="Filtrer par statut (Prospect, Client, Partenaire, Inactif)")
@click.option("--limit", type=int, help="Nombre max de résultats")
def entreprise_list(statut, limit):
    """Lister les entreprises."""
    validate_config()
    formula = f"{{Statut}}='{statut}'" if statut else None
    records = client.list_records("Entreprises", formula=formula, max_records=limit)
    table = RichTable(title=f"Entreprises ({len(records)})")
    table.add_column("ID", style="dim", max_width=20)
    table.add_column("Nom", style="cyan bold")
    table.add_column("Secteur")
    table.add_column("Ville")
    table.add_column("Statut", style="green")
    for r in records:
        f = r["fields"]
        table.add_row(
            r["id"],
            f.get("Nom", ""),
            f.get("Secteur", ""),
            f.get("Ville", ""),
            f.get("Statut", ""),
        )
    console.print(table)


@entreprise.command("add")
@click.option("--nom", required=True, prompt="Nom de l'entreprise")
@click.option("--secteur", default="", prompt="Secteur d'activité")
@click.option("--ville", default="", prompt="Ville")
@click.option("--statut", type=click.Choice(["Prospect", "Client", "Partenaire", "Inactif"]),
              default="Prospect", prompt="Statut")
@click.option("--telephone", default="")
@click.option("--email", default="")
@click.option("--site-web", default="")
def entreprise_add(nom, secteur, ville, statut, telephone, email, site_web):
    """Ajouter une entreprise."""
    validate_config()
    fields = {"Nom": nom, "Statut": statut}
    if secteur:
        fields["Secteur"] = secteur
    if ville:
        fields["Ville"] = ville
    if telephone:
        fields["Téléphone"] = telephone
    if email:
        fields["Email"] = email
    if site_web:
        fields["Site web"] = site_web
    rec = client.create_record("Entreprises", fields)
    console.print(f"[green]Entreprise créée : {rec['id']}[/green]")


@entreprise.command("update")
@click.argument("record_id")
@click.option("--fields", required=True, help='Champs JSON, ex: \'{"Statut":"Client"}\'')
def entreprise_update(record_id, fields):
    """Mettre à jour une entreprise."""
    validate_config()
    data = json.loads(fields)
    client.update_record("Entreprises", record_id, data)
    console.print(f"[green]Entreprise {record_id} mise à jour.[/green]")


@entreprise.command("delete")
@click.argument("record_id")
@click.confirmation_option(prompt="Confirmer la suppression ?")
def entreprise_delete(record_id):
    """Supprimer une entreprise."""
    validate_config()
    client.delete_record("Entreprises", record_id)
    console.print(f"[red]Entreprise {record_id} supprimée.[/red]")


# ---------------------------------------------------------------------------
# Contacts
# ---------------------------------------------------------------------------

@cli.group()
def contact():
    """Gérer les contacts."""
    pass


@contact.command("list")
@click.option("--statut", help="Filtrer par statut")
@click.option("--limit", type=int, help="Nombre max de résultats")
def contact_list(statut, limit):
    """Lister les contacts."""
    validate_config()
    formula = f"{{Statut}}='{statut}'" if statut else None
    records = client.list_records("Contacts", formula=formula, max_records=limit)
    table = RichTable(title=f"Contacts ({len(records)})")
    table.add_column("ID", style="dim", max_width=20)
    table.add_column("Prénom", style="cyan")
    table.add_column("Nom", style="cyan bold")
    table.add_column("Email")
    table.add_column("Poste")
    table.add_column("Statut", style="green")
    for r in records:
        f = r["fields"]
        table.add_row(
            r["id"],
            f.get("Prénom", ""),
            f.get("Nom", ""),
            f.get("Email", ""),
            f.get("Poste", ""),
            f.get("Statut", ""),
        )
    console.print(table)


@contact.command("add")
@click.option("--prenom", required=True, prompt="Prénom")
@click.option("--nom", required=True, prompt="Nom")
@click.option("--email", default="", prompt="Email")
@click.option("--telephone", default="")
@click.option("--poste", default="", prompt="Poste / Fonction")
@click.option("--statut", type=click.Choice(["Nouveau", "Contacté", "Qualifié", "Non intéressé"]),
              default="Nouveau")
@click.option("--source", type=click.Choice(["LinkedIn", "Site web", "Salon", "Recommandation", "Cold email", "Autre"]),
              default=None)
def contact_add(prenom, nom, email, telephone, poste, statut, source):
    """Ajouter un contact."""
    validate_config()
    fields = {"Prénom": prenom, "Nom": nom, "Statut": statut}
    if email:
        fields["Email"] = email
    if telephone:
        fields["Téléphone"] = telephone
    if poste:
        fields["Poste"] = poste
    if source:
        fields["Source"] = source
    rec = client.create_record("Contacts", fields)
    console.print(f"[green]Contact créé : {rec['id']}[/green]")


@contact.command("update")
@click.argument("record_id")
@click.option("--fields", required=True, help='Champs JSON')
def contact_update(record_id, fields):
    """Mettre à jour un contact."""
    validate_config()
    data = json.loads(fields)
    client.update_record("Contacts", record_id, data)
    console.print(f"[green]Contact {record_id} mis à jour.[/green]")


@contact.command("delete")
@click.argument("record_id")
@click.confirmation_option(prompt="Confirmer la suppression ?")
def contact_delete(record_id):
    """Supprimer un contact."""
    validate_config()
    client.delete_record("Contacts", record_id)
    console.print(f"[red]Contact {record_id} supprimé.[/red]")


# ---------------------------------------------------------------------------
# Affaires (Deals)
# ---------------------------------------------------------------------------

@cli.group()
def affaire():
    """Gérer les affaires / opportunités."""
    pass


@affaire.command("list")
@click.option("--etape", help="Filtrer par étape du pipeline")
@click.option("--limit", type=int)
def affaire_list(etape, limit):
    """Lister les affaires."""
    validate_config()
    formula = f"{{Étape}}='{etape}'" if etape else None
    records = client.list_records("Affaires", formula=formula, max_records=limit)
    table = RichTable(title=f"Affaires ({len(records)})")
    table.add_column("ID", style="dim", max_width=20)
    table.add_column("Titre", style="cyan bold")
    table.add_column("Montant", justify="right")
    table.add_column("Étape", style="green")
    table.add_column("Probabilité", justify="right")
    for r in records:
        f = r["fields"]
        montant = f.get("Montant")
        montant_str = f"{montant:,.2f} €" if montant else ""
        prob = f.get("Probabilité")
        prob_str = f"{int(prob * 100)}%" if prob is not None else ""
        table.add_row(r["id"], f.get("Titre", ""), montant_str, f.get("Étape", ""), prob_str)
    console.print(table)


@affaire.command("add")
@click.option("--titre", required=True, prompt="Titre de l'affaire")
@click.option("--montant", type=float, default=0, prompt="Montant (€)")
@click.option("--etape", type=click.Choice(["Prospection", "Qualification", "Proposition", "Négociation", "Gagné", "Perdu"]),
              default="Prospection", prompt="Étape")
def affaire_add(titre, montant, etape):
    """Ajouter une affaire."""
    validate_config()
    fields = {
        "Titre": titre,
        "Étape": etape,
        "Date de création": date.today().isoformat(),
    }
    if montant:
        fields["Montant"] = montant
    rec = client.create_record("Affaires", fields)
    console.print(f"[green]Affaire créée : {rec['id']}[/green]")


@affaire.command("update")
@click.argument("record_id")
@click.option("--fields", required=True, help='Champs JSON')
def affaire_update(record_id, fields):
    """Mettre à jour une affaire."""
    validate_config()
    data = json.loads(fields)
    client.update_record("Affaires", record_id, data)
    console.print(f"[green]Affaire {record_id} mise à jour.[/green]")


# ---------------------------------------------------------------------------
# Activités
# ---------------------------------------------------------------------------

@cli.group()
def activite():
    """Gérer les activités / interactions."""
    pass


@activite.command("list")
@click.option("--type", "type_", help="Filtrer par type (Appel, Email, Réunion, Note, Tâche)")
@click.option("--limit", type=int)
def activite_list(type_, limit):
    """Lister les activités."""
    validate_config()
    formula = f"{{Type}}='{type_}'" if type_ else None
    records = client.list_records("Activités", formula=formula, max_records=limit)
    table = RichTable(title=f"Activités ({len(records)})")
    table.add_column("ID", style="dim", max_width=20)
    table.add_column("Sujet", style="cyan bold")
    table.add_column("Type")
    table.add_column("Date")
    table.add_column("Fait", justify="center")
    for r in records:
        f = r["fields"]
        fait = "x" if f.get("Fait") else ""
        table.add_row(r["id"], f.get("Sujet", ""), f.get("Type", ""), f.get("Date", ""), fait)
    console.print(table)


@activite.command("add")
@click.option("--sujet", required=True, prompt="Sujet")
@click.option("--type", "type_", type=click.Choice(["Appel", "Email", "Réunion", "Note", "Tâche"]),
              required=True, prompt="Type")
@click.option("--description", default="")
def activite_add(sujet, type_, description):
    """Ajouter une activité."""
    validate_config()
    fields = {
        "Sujet": sujet,
        "Type": type_,
        "Date": date.today().isoformat(),
        "Fait": False,
    }
    if description:
        fields["Description"] = description
    rec = client.create_record("Activités", fields)
    console.print(f"[green]Activité créée : {rec['id']}[/green]")


@activite.command("done")
@click.argument("record_id")
def activite_done(record_id):
    """Marquer une activité comme faite."""
    validate_config()
    client.update_record("Activités", record_id, {"Fait": True})
    console.print(f"[green]Activité {record_id} marquée comme faite.[/green]")


# ---------------------------------------------------------------------------
# Recherche globale
# ---------------------------------------------------------------------------

@cli.command()
@click.argument("query")
def search(query):
    """Recherche dans toutes les tables CRM."""
    validate_config()
    tables_to_search = {
        "Entreprises": ["Nom", "Secteur", "Ville"],
        "Contacts": ["Prénom", "Nom", "Email", "Poste"],
        "Affaires": ["Titre"],
        "Activités": ["Sujet"],
    }

    found = False
    for table_name, fields in tables_to_search.items():
        # Construit une formule OR sur les champs texte
        conditions = [f"FIND(LOWER('{query}'), LOWER({{{f}}}))" for f in fields]
        formula = f"OR({', '.join(conditions)})"

        records = client.list_records(table_name, formula=formula)
        if records:
            found = True
            console.print(f"\n[bold]{table_name}[/bold] ({len(records)} résultat(s))")
            for r in records:
                console.print(f"  [{r['id']}] {r['fields']}")

    if not found:
        console.print(f"[yellow]Aucun résultat pour '{query}'.[/yellow]")


def main():
    cli()


if __name__ == "__main__":
    main()
