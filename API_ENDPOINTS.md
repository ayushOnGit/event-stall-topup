# API Endpoints

## Base URL
```
https://kiis0e7lfj.execute-api.ap-south-1.amazonaws.com/uat
```

## Authentication
```
Authorization: Bearer <jwt-token>
```

## Endpoints

### Login
- **Method:** `POST`
- **Endpoint:** `/login`
- **Body:**
  ```json
  {
    "username": "test5",
    "password": "Test123@"
  }
  ```

### Register
- **Method:** `POST`
- **Endpoint:** `/register`
- **Body:**
  ```json
  {
    "username": "newuser",
    "password": "Password123@",
    "email": "user@example.com"
  }
  ```

### Get Menu Items
- **Method:** `GET`
- **Endpoint:** `/menu`
- **Headers:** `Authorization: Bearer <token>`

### Add Menu Item
- **Method:** `POST`
- **Endpoint:** `/menu`
- **Headers:** `Authorization: Bearer <token>`
- **Body:**
  ```json
  {
    "food": "Pizza Margherita",
    "price": 12.99,
    "vendor_name": "Mario Restaurant"
  }
  ```

### Delete Menu Item
- **Method:** `DELETE`
- **Endpoint:** `/menu`
- **Headers:** `Authorization: Bearer <token>`
- **Body:**
  ```json
  {
    "food": "Pizza Margherita",
    "vendor_name": "Mario Restaurant"
  }
  ```

### Process Payment
- **Method:** `POST`
- **Endpoint:** `/payment`
- **Headers:** `Authorization: Bearer <token>`
- **Body:**
  ```json
  {
    "amount": 12.99,
    "currency": "USD",
    "order_id": "order_123"
  }
  ```

### Verify Payment
- **Method:** `POST`
- **Endpoint:** `/payment/verify`
- **Headers:** `Authorization: Bearer <token>`
- **Body:**
  ```json
  {
    "payment_id": "pay_123",
    "order_id": "order_123"
  }
  ```

### Sync Transactions
- **Method:** `POST`
- **Endpoint:** `/sync`
- **Headers:** `Authorization: Bearer <token>`
- **Body:**
  ```json
  {
    "last_sync_time": "2025-10-22T10:00:00Z",
    "device_id": "device_123"
  }
  ```



