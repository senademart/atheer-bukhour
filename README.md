# أثير للبخور — ATHEER BUKHOUR

Boutique vitrine bilingue (**Arabe RTL / Français LTR**) pour la marque **أثير — ATHEER BUKHOUR**, conçue spécialement pour le marché algérien avec **paiement à la livraison (COD)** et calcul automatique des frais de livraison pour les **58 wilayas**.

## ✨ Fonctionnalités
- **Bilingue instantané** : Arabe (par défaut, RTL) ↔ Français (LTR) avec sauvegarde du choix.
- **Catalogue de luxe** : 3 offres prêtes (Classique 100g, Mélange Royal 200g, Coffret Prestige Cadeau).
- **Panier latéral & Commande directe (COD)** : ajout rapide, quantités, barre de livraison offerte.
- **58 wilayas d'Algérie** : tarifs *À domicile* et *Stop Desk* dynamiques.
- **Validation du numéro algérien** (`05 / 06 / 07`).
- **Confirmation immédiate** : récapitulatif avec bouton **WhatsApp pré-rempli**, copie du résumé et webhook optionnel (Formspree / Google Sheets).

## ⚙️ Personnalisation rapide
Ouvrez simplement [`js/data.js`](js/data.js) pour modifier :
1. **`whatsappNumber`** : votre vrai numéro WhatsApp au format `2135XXXXXXXX` (sans `+` ni espaces).
2. **`instagramUrl`**, **`tiktokUrl`**, **`email`** : vos liens officiels.
3. **`ATHEER_PRODUCTS`** : vos vrais prix en DA, poids et descriptions.
4. **`ATHEER_WILAYAS`** : vos tarifs de livraison exacts (ex. Yalidine / ZR Express).
5. **`freeDeliveryThreshold`** : seuil de livraison gratuite en DA (ou `null` pour désactiver).
6. **`orderWebhookUrl`** *(optionnel)* : collez un lien Formspree ou Google Apps Script pour recevoir automatiquement chaque commande par e-mail ou dans Google Sheets.

## 🚀 Déploiement sur GitHub Pages
Le fichier `.github/workflows/deploy.yml` est déjà configuré :
1. Poussez ce dossier sur la branche `main` de votre dépôt GitHub.
2. Sur GitHub, allez dans **Settings → Pages → Source** et sélectionnez **GitHub Actions**.
3. Votre site sera en ligne automatiquement à l'adresse `https://<votre-pseudo>.github.io/<nom-du-depot>/`.
