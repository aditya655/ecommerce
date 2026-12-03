# Sequence Diagrams: <App Name> v2
_Last updated: YYYY-MM-DD_

<!--
Only draw flows where several parts talk to each other and the order matters
(login, logout, saving profile/settings). Simple UI-only features don't need one.
Mermaid:  ->> request,  -->> response,  alt/else = success vs. failure.
-->

## Flow: <name, e.g. Log in>
**Covers:** US-  ·  **Tests:** TC-

```mermaid
sequenceDiagram
    actor User
    participant A as Component A
    participant B as Component B
    User->>A: does something
    A->>B: request
    alt success
        B-->>A: ok
        A-->>User: success
    else failure
        B-->>A: error
        A-->>User: error message
    end
```

**Error cases:**
-

**Security notes:** <!-- passwords, cookies, tokens: how they're protected -->
-

---

## Flow: <name, e.g. Log out>
**Covers:** US-  ·  **Tests:** TC-

```mermaid
sequenceDiagram
    actor User
```

---

## Flow: <name, e.g. Update profile / save settings>
**Covers:** US-  ·  **Tests:** TC-

```mermaid
sequenceDiagram
    actor User
```
