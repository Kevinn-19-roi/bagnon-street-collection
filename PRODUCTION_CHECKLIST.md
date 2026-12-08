# Production Checklist

Date : 2026-07-15

## Technique

- TypeScript : a verifier a chaque sprint.
- ESLint : a verifier a chaque sprint.
- Build production : a verifier a chaque sprint.
- Vercel production : verifier `READY` apres chaque push sur `main`.
- Logs runtime Vercel : verifier l'absence d'erreurs critiques apres deploiement.
- Supabase : ne jamais appliquer de migration destructive.
- Emails : verifier `RESEND_API_KEY` en production avant activation des declencheurs Resend.
- Audit npm : traiter la vulnerabilite transitive `sharp` via une montee Next planifiee, sans `npm audit fix --force` non valide.

## SEO

- `/robots.txt` present.
- `/sitemap.xml` present.
- Pages produit avec metadata dynamique.
- Pages produit avec donnees structurees Product.
- Pages privees et transactionnelles en `noindex`.
- Pages legales en `noindex` tant que les textes officiels ne sont pas fournis.

## Securite

- Routes admin protegees cote serveur.
- Actions admin protegees par `requireAdmin()`.
- Service role Supabase reservee au serveur.
- Confirmation Wave manuelle protegee par RPC atomique.
- Headers de securite actives via Next config.
- Emails transactionnels : ne jamais exposer `RESEND_API_KEY`, ne jamais bloquer une operation metier si un email echoue.

## Validation manuelle avant lancement public

- Tester inscription, connexion et deconnexion avec un compte client.
- Tester connexion admin et toutes les pages admin.
- Tester creation commande visiteur et client connecte.
- Tester paiement Wave manuel et confirmation admin.
- Verifier decrement stock une seule fois.
- Verifier messages WhatsApp client/admin avec une vraie commande.
- Relire et publier les pages legales avec contenu officiel.
- Configurer le domaine public final si necessaire.
- Valider explicitement l'envoi des donnees de commande client vers Resend avant branchement des notifications automatiques.
- Configurer Supabase Auth SMTP avec Resend si le template mot de passe oublie Bagnon Street doit etre envoye par Supabase.

### Commande pilote Wave (avec accord de l’équipe)

- Avant le pilote : vérifie que le lien de paiement ouvre le bon compte marchand Wave et sélectionne un article de recette à faible montant.
- Passe une commande depuis un téléphone. Vérifie le tarif de livraison, le montant exact, puis conserve le lien privé et le reçu Wave.
- Dans l’admin, confirme seulement après avoir retrouvé la transaction réelle et son montant dans Wave Business. Saisis la référence du reçu.
- Vérifie que le statut du suivi change et que le stock baisse une seule fois, puis contrôle l’e-mail en boîte de réception si un destinataire de recette a été renseigné.
- En cas de rupture ou de montant discordant après réception : ne confirme pas une autre commande à la place. Traite la transaction avec l’équipe.
- La création d’une commande en attente ne réserve pas le stock. Pour les ventes à forte demande, traiter en priorité la réservation temporaire avec expiration et rapprochement des paiements plutôt que d’ajouter un délai arbitraire.
