const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Content-Type': 'application/json' };
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers });
const digits = (value: string) => value.replace(/\D/g, '');
const brPhone = (value: string) => { const n = digits(value); return n.startsWith('55') ? n : `55${n}`; };
async function send(to: string, payload: Record<string, unknown>) {
  const version = Deno.env.get('META_GRAPH_API_VERSION') || 'v24.0';
  const phoneId = Deno.env.get('META_WHATSAPP_PHONE_NUMBER_ID'); const accessToken = Deno.env.get('META_WHATSAPP_ACCESS_TOKEN');
  if (!phoneId || !accessToken) throw new Error('WhatsApp API não configurada no Supabase.');
  const response = await fetch(`https://graph.facebook.com/${version}/${phoneId}/messages`, { method: 'POST', headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ messaging_product: 'whatsapp', to, ...payload }) });
  const result = await response.json().catch(() => ({})); if (!response.ok) throw new Error(result?.error?.message || 'A Meta recusou a mensagem.'); return result;
}
Deno.serve(async request => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers });
  if (request.method !== 'POST') return reply({ error: 'Método não permitido.' }, 405);
  try {
    const data = await request.json(); const customer = data.customer || {}; const booking = data.booking || {}; const owner = brPhone(Deno.env.get('WHATSAPP_OWNER_PHONE') || '');
    if (owner.length < 12 || !booking.date || !booking.time) return reply({ error: 'Telefone da barbearia, data e horário são obrigatórios.' }, 400);
    const body = ['💈 Novo agendamento na Blue Blade', '', `Cliente: ${customer.name || 'Não informado'}`, `Telefone: ${customer.phone || 'Não informado'}`, `E-mail: ${customer.email || 'Não informado'}`, `Data: ${booking.date}`, `Horário: ${booking.time}`, `Serviço(s): ${booking.services || 'Não informado'}`].join('\n');
    await send(owner, { type: 'text', text: { preview_url: false, body } });
    let customerSent = false; const template = Deno.env.get('WHATSAPP_CUSTOMER_TEMPLATE_NAME'); const phone = customer.phone ? brPhone(customer.phone) : '';
    if (template && phone.length >= 12) { await send(phone, { type: 'template', template: { name: template, language: { code: Deno.env.get('WHATSAPP_CUSTOMER_TEMPLATE_LANGUAGE') || 'pt_BR' }, components: [{ type: 'body', parameters: [{ type: 'text', text: customer.name || 'cliente' }, { type: 'text', text: booking.date }, { type: 'text', text: booking.time }] }] } }); customerSent = true; }
    return reply({ ok: true, ownerSent: true, customerSent });
  } catch (error) { console.error(error); return reply({ error: error instanceof Error ? error.message : 'Erro interno.' }, 500); }
});
