# WhatsApp Cloud API

Configure estes segredos no Supabase Edge Functions (nunca no HTML/JavaScript):

```text
META_WHATSAPP_ACCESS_TOKEN=token da Meta
META_WHATSAPP_PHONE_NUMBER_ID=id do telefone WhatsApp Business
WHATSAPP_OWNER_PHONE=5594992270764
META_GRAPH_API_VERSION=v24.0
```

Para confirmação automática também ao cliente, crie/aprove um template na Meta e adicione `WHATSAPP_CUSTOMER_TEMPLATE_NAME` e `WHATSAPP_CUSTOMER_TEMPLATE_LANGUAGE=pt_BR`.

Deploy: `supabase functions deploy whatsapp-send`.
