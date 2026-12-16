# TAWLA — Rapport d'audit

Date : 2026-12-15
Périmètre : code source complet (`app/`, `components/`, `lib/`, `supabase/migrations/`, `tests/`), lu fichier par fichier. Les pages ont été analysées par lecture du code et des types. Aucun test navigateur ni test contre la base Supabase distante n'a été exécuté.

## Méthode

1. Lecture de l'arborescence et des fichiers de configuration.
2. Vérification des points d'entrée : API Routes, Server Actions, proxy, services, validators.
3. Vérification des règles métier : transitions, permissions, calculs, limites.
4. Vérification du design et du responsive par lecture des classes et de la structure.
5. Exécution de `npm run lint`, `npm test` et `npm run build`.

## État initial constaté

| Élément | Résultat |
| --- | --- |
| `tsc --noEmit` | OK |
| Vitest | 24 fichiers, 188 tests verts |
| Build de production | OK |
| Migrations SQL | 11 fichiers présents, aucune migration destructive |
| Tests navigateur (Playwright) | Absents |

Le projet était déjà solide sur le fond : prix calculés en base, transitions validées côté SQL et côté application, permissions vérifiées côté serveur, validations Zod strictes, RLS, en-têtes de sécurité. L'audit a porté sur les écarts entre l'existant et les exigences de la mission.

## Problèmes identifiés

### Priorité haute

| # | Problème | Constat vérifié | Statut |
| --- | --- | --- | --- |
| P1 | Page de connexion incomplète | Pas d'affichage/masquage du mot de passe, pas d'indicateur de chargement, pas de validation locale des champs. `loginAction` redirigeait à chaque erreur. | **Corrigé** |
| P2 | Recherche des plats absente | `ClientMenu` n'avait aucun champ de recherche. Exigence A.6. | **Corrigé** |
| P3 | Filtres de régimes absents | Seuls les allergènes étaient filtrables. `lib/menu/dietary.ts` ne gérait que les allergènes. Exigence A.7. | **Corrigé** |
| P4 | Fiche détaillée du plat absente | Les cartes affichaient l'image et le texte sans écran de détail. Exigence A.8. | **Corrigé** |
| P5 | Message d'annulation incorrect | Le suivi affichait toujours « Vous avez annulé cette commande », même quand le personnel avait annulé. | **Corrigé** |

### Priorité moyenne

| # | Problème | Constat vérifié | Statut |
| --- | --- | --- | --- |
| P6 | Tableau de bord admin incomplet | Pas de panier moyen, pas de note moyenne des clients, pas de graphique, pas de liens rapides. Exigence D. | **Corrigé** |
| P7 | Tableau cuisine sans priorisation ni historique | Aucun tri par ancienneté, pas de badge « En retard », pas d'historique du jour. Exigences B. | **Corrigé** |
| P8 | Navigation admin sans état actif | `app/admin/layout.tsx` utilisait des liens sans indication de page courante, sans défilement mobile. | **Corrigé** |
| P9 | Identité visuelle peu conforme | Palette rouge foncé / pierre, sans jetons de design, sans composants communs. Exigence 4. | **Corrigé** |
| P10 | Page d'accueil sans identité | Page minimale sans hiérarchie visuelle. | **Corrigé** |

### Priorité basse / Limites documentées

| # | Point | Détail | Statut |
| --- | --- | --- | --- |
| L1 | Paiement en ligne réel | Le fournisseur `fake` est le seul implémenté. Aucune intégration bancaire n'est simulée comme réelle. | Assumé, conforme à la consigne |
| L2 | Rate limiting en mémoire | Les compteurs HTTP sont par instance serveur. La limite de commande faisant autorité est en SQL. | Documenté |
| L3 | Notifications push / PWA | Non présentes. | Hors périmètre de cette passe |
| L4 | Traductions espaces professionnels | Client, erreurs et page confidentialité sont en fr/ar/en. Cuisine, service et admin restent en français (outil interne), comme avant. | Assumé, exigence 9 |
| L5 | Tests Playwright | Non ajoutés : aucun environnement navigateur/base n'est configuré dans le projet pour un test de bout en bout fiable. | Non fait, signalé |

## Vérifications de logique métier (conformité constatée)

- Transitions : `new → preparing → ready → served`, annulation depuis `new/preparing/ready`, aucune réactivation depuis `served/cancelled`. Vérifié dans `lib/orders/transitions.ts`, les Server Actions et les tests. Les Server Actions refusent aussi un rôle hors périmètre (403), même avec une requête forgée.
- Commande client : le client ne peut annuler que depuis `new` (RPC `cancel_my_order`, jeton + appartenance vérifiés).
- Panier : quantités bornées 1–20, panier conservé dans `localStorage`, total affiché indicatif, le prix final vient de PostgreSQL via `create_order`. Le formulaire est désactivé pendant l'envoi (protection double soumission).
- Tables : jeton 32 caractères base64url, régénération = ancien QR invalide, table fermée = commande refusée (`table_inactive`).
- Paiements : additions, paiements partiels, partage égal / par personne / par plat calculés par Postgres ; webhook signé sur le corps brut, montant vérifié, transition `pending → paid/failed` unique et idempotente.
- Personnel : rôles vérifiés dans la table `staff` côté serveur, contrôle dans le proxy et dans chaque Server Action.
- Demandes : type limité à `waiter|bill|water|other`, anti-doublon par type, annulation possible, traitement réservé au service/à l/admin.
- Fidélité : numéro haché, consentement explicite, attribution après commande, échec fidélité non bloquant pour la commande.
- Évaluations : une seule note par commande `served`, écriture uniquement par RPC, lecture réservée au personnel.
- Sécurité : clé secrète lue uniquement côté serveurs (`lib/supabase/service.ts`), jamais préfixée `NEXT_PUBLIC_`; aucune politique RLS désactivée; aucune erreur SQL renvoyée au client.

## Responsive et accessibilité (par lecture du code)

- Largeurs des pages limitées à `max-w-2xl` (client) ou `max-w-6xl` (staff/admin), `overflow-x-auto` sur les tableaux et les barres de navigation.
- Cibles tactiles ≥ 44 px sur les actions principales.
- Bouton de filtre avec `aria-pressed`, dialogues avec `role="dialog"`, `aria-modal`, fermeture par Échap pour la fiche plat, annonces `aria-live` pour les statuts, focus visible global ajouté dans `globals.css`.
- Mode simple conservé (texte et boutons agrandis).
- Non vérifié visuellement sur les largeurs 375 / 390 / 430 px, tablette et ordinateur : à contrôler dans un navigateur.

## Migrations

Aucune migration ajoutée dans cette passe. Les règles métier et les tables existantes couvrent les besoins corrigés ; aucune table ou politique n'a été modifiée ou supprimée.
