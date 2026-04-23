# Party Platform API Documentation

This document describes the RESTful API provided by the Next.js backend for the Party Digital Platform.

## 1. Authentication

### `POST /api/auth/login`
Authenticates a user (Adhérent or Admin) and returns a JWT token.

**Request Body:**
```json
{
  "identifier": "12345678", // Numéro national ou numéro d'adhésion
  "password": "secure_password"
}
```

**Response (200 OK):**
```json
{
  "message": "Connexion réussie",
  "token": "eyJhbGciOiJIUzI1NiIsInR...",
  "user": {
    "id": 1,
    "nom": "Doe",
    "prenom": "John",
    "email": "john.doe@example.com",
    "role": "MEMBRE",
    "numero_adhesion": "ADH-2023-001"
  }
}
```

## 2. Member Profile

All profile routes require the `Authorization: Bearer <token>` header.

### `GET /api/profile`
Retrieves the logged-in user's profile information.

**Response (200 OK):**
```json
{
  "id": 1,
  "nom": "Doe",
  "prenom": "John",
  "numero_national": "12345678",
  "email": "john.doe@example.com",
  "telephone": "+212600000000",
  "statut": "ACTIF",
  "role_id": 1,
  "role": {
    "id": 1,
    "nom": "MEMBRE"
  },
  "membre": {
    "numero_adhesion": "ADH-2023-001",
    "date_adhesion": "2023-01-01T00:00:00.000Z",
    "federation": "Rabat",
    "statut_cotisation": "VALIDE"
  }
}
```

### `PUT /api/profile`
Updates non-sensitive profile information.

**Request Body (Partial):**
```json
{
  "email": "nouveau.email@example.com",
  "telephone": "+212611111111",
  "federation": "Casablanca"
}
```

**Response (200 OK):**
```json
{
  "message": "Profil mis à jour avec succès"
}
```

## 3. Payments (Cotisations & Dons)

All payment routes require the `Authorization: Bearer <token>` header.

### `GET /api/payments`
Retrieves the payment history for the logged-in member.

**Response (200 OK):**
```json
[
  {
    "id": 1,
    "membre_id": 1,
    "montant": 250.00,
    "date_paiement": "2023-10-15T10:00:00.000Z",
    "type": "COTISATION_ANNUELLE",
    "statut": "VALIDE"
  }
]
```

### `POST /api/payments`
Simulates a payment transaction through a banking API.

**Request Body:**
```json
{
  "montant": 250,
  "type": "COTISATION_ANNUELLE"
}
```

**Response (200 OK):**
```json
{
  "message": "Paiement effectué avec succès. Reçu généré.",
  "paiement": {
    "id": 2,
    "membre_id": 1,
    "montant": 250,
    "type": "COTISATION_ANNUELLE",
    "statut": "VALIDE",
    "date_paiement": "2023-11-20T12:00:00.000Z"
  },
  "receiptUrl": "/api/payments/receipt/2"
}
```

## 4. Documents Officiels

### `GET /api/documents`
Retrieves a list of official party documents. Requires the `Authorization: Bearer <token>` header.

**Response (200 OK):**
```json
[
  {
    "id": 1,
    "titre": "Règlement Intérieur du Parti",
    "type": "REGLEMENT",
    "url": "/documents/reglement-interieur.pdf",
    "lecture_seule": true
  }
]
```

## 5. Notifications

### `GET /api/notifications`
Retrieves the list of notifications for the logged-in user.

**Response (200 OK):**
```json
[
  {
    "id": 1,
    "destinataire_id": 1,
    "contenu": "Votre paiement a été validé.",
    "date_envoi": "2023-11-20T12:01:00.000Z",
    "type": "PAYMENT_SUCCESS"
  }
]
```

## 6. Admin Endpoints

Both of these routes require the user to have an admin role (e.g., `ADMIN_SECRETARIAT` or `BUREAU_EXECUTIF`).

### `GET /api/admin/stats`
Retrieves aggregated statistical data for the platform.

**Response (200 OK):**
```json
{
  "totalAdherents": 1542,
  "validPaymentsCount": 1400,
  "totalRevenue": "350000",
  "timestamp": "2023-11-20T12:05:00.000Z"
}
```
