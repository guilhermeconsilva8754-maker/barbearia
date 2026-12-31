const accountKey = "blue_blade_account",
  sessionKey = "blue_blade_session",
  contactsKey = "blue_blade_contacts";
let editingId = null,
  isLogin = true;
const $ = (id) => document.getElementById(id),
  customerIdentity = (user) => String(user?.id || user?.email || "").trim().toLowerCase(),
  getAccount = () => {
    try {
      return JSON.parse(localStorage.getItem(accountKey) || "null");
    } catch (e) {
      return null;
    }
  },
  getContacts = () => {
    try {
      const v = JSON.parse(localStorage.getItem(contactsKey) || "[]");
      return Array.isArray(v) ? v : [];
    } catch (e) {
      return [];
    }
  },
  show = (id, on) => $(id).classList.toggle("hidden", !on),
  formatPhone = (v) => {
    let d = v.replace(/\D/g, "").slice(0, 11);
    return d.length > 10
      ? d.replace(/^(\d{2})(\d{5})(\d{4})/, "($1) $2-$3")
      : d;
  },
  initials = (n) =>
    n
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((x) => x[0])
      .join("")
      .toUpperCase(),
  safe = (s) =>
    s.replace(
      /[&<>"']/g,
      (x) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[x],
    );
function render() {
  let q = $("searchInput").value.toLowerCase(),
    all = getContacts(),
    list = all.filter((c) => (c.name + c.phone).toLowerCase().includes(q));
  $("contactCount").textContent = all.length;
  $("contactList").innerHTML = list
    .map(
      (c) =>
        `<article class="contact-card"><div class="contact-info"><div class="avatar">${initials(c.name)}</div><div><strong>${safe(c.name)}</strong><span>${safe(c.phone)}</span></div></div><div><button class="icon-button" data-edit="${c.id}">✎</button><button class="icon-button" data-del="${c.id}">⌫</button></div></article>`,
    )
    .join("");
  $("contactList").classList.toggle("hidden", !list.length);
  $("emptyState").classList.toggle("hidden", list.length > 0);
}
function openApp() {
  show("authView", false);
  show("contactsView", true);
  $("userGreeting").textContent =
    "Olá, " + (getAccount().name || getAccount().email);
  render();
}
function openModal(c) {
  editingId = c?.id || null;
  $("modalTitle").textContent = editingId ? "Editar contato" : "Novo contato";
  $("contactName").value = c?.name || "";
  $("contactPhone").value = c?.phone || "";
  show("contactModal", true);
}
function closeModal() {
  show("contactModal", false);
  editingId = null;
}
$("authForm").onsubmit = (e) => {
  e.preventDefault();
  let email = $("email").value.trim().toLowerCase(),
    phone = $("loginPhone").value.trim(),
    name = $("userName").value.trim(),
    digits = phone.replace(/\D/g, "");
  if (!email || digits.length < 8 || (!isLogin && !name))
    return ($("authMessage").textContent =
      "Informe um e-mail e telefone válidos.");
  let saved = getAccount();
  if (isLogin) {
    if (!saved || saved.email !== email || saved.phone !== phone)
      return ($("authMessage").textContent =
        "E-mail ou telefone não encontrados.");
  } else {
    if (saved)
      return ($("authMessage").textContent =
        "Já existe uma conta neste navegador.");
    const acc = { name, email, phone };
    localStorage.setItem(accountKey, JSON.stringify(acc));
    try {
      const l = (function () {
        try {
          const v = JSON.parse(
            localStorage.getItem("blue_blade_users") || "[]",
          );
          return Array.isArray(v) ? v : [];
        } catch (e) {
          return [];
        }
      })();
      if (Array.isArray(l) && !l.some((u) => u && u.email === email)) {
        l.push({ ...acc, stamps: 0 });
        localStorage.setItem("blue_blade_users", JSON.stringify(l));
      }
    } catch (e) {
      localStorage.setItem(
        "blue_blade_users",
        JSON.stringify([{ ...acc, stamps: 0 }]),
      );
    }
  }
  localStorage.setItem(sessionKey, "1");
  openApp();
};
$("toggleAuth").onclick = () => {
  isLogin = !isLogin;
  $("nameField").classList.toggle("hidden", isLogin);
  $("authTitle").textContent = isLogin
    ? "Entrar na sua conta"
    : "Criar sua conta";
  $("authButtonText").textContent = isLogin ? "Entrar" : "Criar conta";
  $("toggleAuth").textContent = isLogin
    ? "Ainda não tenho uma conta"
    : "Já tenho uma conta";
};
$("loginPhone").oninput = (e) => (e.target.value = formatPhone(e.target.value));
$("logoutButton").onclick = () => {
  localStorage.removeItem(sessionKey);
  show("contactsView", false);
  show("authView", true);
};
$("newContactButton").onclick = () => openModal();
document.querySelector("#emptyState .outline-button").onclick = () =>
  openModal();
$("closeModal").onclick = closeModal;
$("cancelModal").onclick = closeModal;
$("searchInput").oninput = render;
$("contactPhone").oninput = (e) =>
  (e.target.value = formatPhone(e.target.value));
$("contactList").onclick = (e) => {
  let edit = e.target.closest("[data-edit]"),
    del = e.target.closest("[data-del]");
  if (edit) openModal(getContacts().find((c) => c.id === edit.dataset.edit));
  if (del && confirm("Excluir este contato?")) {
    localStorage.setItem(
      contactsKey,
      JSON.stringify(getContacts().filter((c) => c.id !== del.dataset.del)),
    );
    render();
  }
};
$("contactForm").onsubmit = (e) => {
  e.preventDefault();
  let name = $("contactName").value.trim(),
    phone = $("contactPhone").value.trim();
  if (name.length < 2 || phone.replace(/\D/g, "").length < 8)
    return ($("contactMessage").textContent =
      "Informe nome e telefone válidos.");
  let all = getContacts();
  if (editingId) {
    let i = all.findIndex((c) => c.id === editingId);
    all[i] = { ...all[i], name, phone };
  } else all.unshift({ id: Date.now().toString(), name, phone });
  localStorage.setItem(contactsKey, JSON.stringify(all));
  closeModal();
  render();
};
if (localStorage.getItem(sessionKey) && getAccount()) openApp();
(() => {
  const priceGrid = document.querySelector(".price-grid");
  if (!priceGrid) return;
  const calculator = document.createElement("section");
  calculator.className = "calculator-box";
  calculator.innerHTML =
    '<div><p class="eyebrow">SEU ATENDIMENTO</p><h2>Resumo dos serviços</h2><div id="selectedServices" class="selected-services"><span class="calculator-empty">Nenhum serviço selecionado.</span></div></div><div class="calculator-total"><span>Total</span><strong id="serviceTotal">R$ 0,00</strong><button id="clearServices" class="outline-button" type="button">Limpar seleção</button></div>';
  priceGrid.after(calculator);
  const selected = new Map();
  const money = (value) =>
    value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const update = () => {
    const area = document.getElementById("selectedServices");
    const total = [...selected.values()].reduce(
      (sum, item) => sum + item.price,
      0,
    );
    area.innerHTML = selected.size
      ? [...selected.values()]
          .map(
            (item) =>
              `<span class="selected-service">${item.name} <b>${money(item.price)}</b><button data-remove="${item.name}" type="button">×</button></span>`,
          )
          .join("")
      : '<span class="calculator-empty">Nenhum serviço selecionado.</span>';
    document.getElementById("serviceTotal").textContent = money(total);
    priceGrid
      .querySelectorAll(".price-card")
      .forEach((card) =>
        card.classList.toggle(
          "chosen",
          selected.has(card.querySelector("h3").textContent),
        ),
      );
  };
  priceGrid.querySelectorAll(".price-card").forEach((card) => {
    const button = card.querySelector("button");
    button.onclick = () => {
      const name = card.querySelector("h3").textContent;
      const price = Number(
        card
          .querySelector("strong")
          .textContent.replace("R$", "")
          .replace(".", "")
          .replace(",", ".")
          .trim(),
      );
      selected.has(name)
        ? selected.delete(name)
        : selected.set(name, { name, price });
      update();
    };
  });
  calculator.onclick = (event) => {
    const remove = event.target.closest("[data-remove]");
    if (remove) {
      selected.delete(remove.dataset.remove);
      update();
    }
    if (event.target.id === "clearServices") {
      selected.clear();
      update();
    }
  };
  update();
})();

(() => {
  const screen = document.getElementById("paymentScreen");
  if (!screen) return;

  const headerText = screen.querySelector(".payment-header p:not(.eyebrow)");
  const label = screen.querySelector(".pix-label");
  const title = screen.querySelector(".pix-details h3");
  const description = screen.querySelector(".pix-details > p");
  const pixKey = screen.querySelector(".pix-key");
  const confirmButton = document.getElementById("confirmPix");
  const status = document.getElementById("pixStatus");

  if (headerText)
    headerText.textContent =
      "Seu horário já fica agendado. Escolha como deseja confirmar o atendimento.";
  if (label) label.textContent = "PAGAMENTO";
  if (title) title.textContent = "Pague";
  if (description)
    description.textContent =
      "Você pode pagar pessoalmente no salão e manter este horário reservado.";
  // Mantém somente a chave Pix; o QR Code permanece removido.
  if (confirmButton) {
    confirmButton.innerHTML = "Finalizar e agendar <span>✓</span>";
    confirmButton.addEventListener("click", () => {
      if (status)
        status.textContent =
          "Horário agendado! O pagamento será feito no salão.";
    });
  }

  const todayButton = document.createElement("button");
  todayButton.type = "button";
  todayButton.className = "outline-button payment-today-button";
  todayButton.textContent = "Avisar que vou cortar hoje";
  todayButton.onclick = () => {
    const selectedProfessional = document.querySelector(
      "#paymentScreen .professional-option.selected",
    )?.dataset.professional;
    const phone =
      selectedProfessional === "luan" ? "559492191957" : "5594992270764";
    const message = encodeURIComponent(
      "Olá! Vou cortar hoje na Blue Blade. Gostaria de avisar e confirmar meu atendimento.",
    );
    window.open(`https://wa.me/${phone}?text=${message}`, "_blank");
  };
  confirmButton?.after(todayButton);

  const note = document.createElement("p");
  note.className = "payment-choice-note";
  note.textContent =
    "Se for cortar hoje, envie uma mensagem para (94) 99227-0764.";
  todayButton.after(note);
})();
(() => {
  const calculator = document.querySelector(".calculator-box");
  if (!calculator) return;
  const loyaltyKey = "blue_blade_loyalty_stamps";
  let stamps = Number(localStorage.getItem(loyaltyKey) || 0);
  const payment = document.createElement("section");
  payment.className = "payment-area";
  payment.innerHTML =
    '<div class="payment-copy"><p class="eyebrow">RESERVE SEU HORÁRIO</p><h2>Pagamento da reserva</h2><p>Para confirmar o horário, pague apenas <strong>40% do valor</strong> dos serviços. O restante será pago pessoalmente na barbearia.</p><div class="payment-values"><div><span>Valor dos serviços</span><strong id="paymentFull">R$ 0,00</strong></div><div><span>Pagamento agora (40%)</span><strong id="paymentDeposit">R$ 0,00</strong></div><div><span>Restante na barbearia</span><strong id="paymentBalance">R$ 0,00</strong></div></div><button id="payReservation" class="primary-button" type="button">Pagar 40% e reservar <span>→</span></button><p id="paymentStatus" class="payment-status"></p></div><div class="loyalty-card"><img src="WhatsApp Image 2026-12-08 at 23.38.52.jpeg" alt="Cartão fidelidade Blue Blade"><div id="stampOverlay" class="stamp-overlay"></div><div class="loyalty-message" id="loyaltyMessage"></div></div>';
  calculator.after(payment);
  const money = (value) =>
    value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const getTotal = () =>
    Number(
      document
        .getElementById("serviceTotal")
        .textContent.replace(/[^\d,]/g, "")
        .replace(".", "")
        .replace(",", ".") || 0,
    );
  const updatePayment = () => {
    const total = getTotal();
    document.getElementById("paymentFull").textContent = money(total);
    document.getElementById("paymentDeposit").textContent = money(total * 0.4);
    document.getElementById("paymentBalance").textContent = money(total * 0.6);
    renderStamps();
  };
  const renderStamps = () => {
    const overlay = document.getElementById("stampOverlay");
    overlay.innerHTML = Array.from(
      { length: 5 },
      (_, i) =>
        `<span class="stamp ${i < stamps ? "filled" : ""}">${i < stamps ? "✓" : ""}</span>`,
    ).join("");
    document.getElementById("loyaltyMessage").textContent =
      stamps >= 5
        ? "Parabéns! Você completou seu cartão virtual e ganhou um serviço grátis."
        : "";
  };
  document.getElementById("payReservation").onclick = () => {
    if (getTotal() <= 0) {
      document.getElementById("paymentStatus").textContent =
        "Selecione pelo menos um serviço antes de pagar.";
      return;
    }
    if (stamps >= 5) {
      stamps = 0;
      localStorage.setItem(loyaltyKey, stamps);
      document.getElementById("paymentStatus").textContent =
        "Cartão completo utilizado. Um novo cartão foi iniciado!";
    } else {
      stamps++;
      localStorage.setItem(loyaltyKey, stamps);
      document.getElementById("paymentStatus").textContent =
        "Pagamento de 40% confirmado! Horário reservado.";
    }
    renderStamps();
  };
  const observer = new MutationObserver(updatePayment);
  observer.observe(document.getElementById("serviceTotal"), {
    childList: true,
    subtree: true,
  });
  updatePayment();
})();
(() => {
  const key = "blue_blade_loyalty_stamps";
  let stamps = Number(localStorage.getItem(key) || 0);
  const overlay = document.getElementById("stampOverlay"),
    button = document.getElementById("payReservation"),
    status = document.getElementById("paymentStatus"),
    message = document.getElementById("loyaltyMessage");
  if (!overlay || !button) return;
  const draw = () => {
    overlay.innerHTML = Array.from(
      { length: 6 },
      (_, i) =>
        `<span class="stamp stamp-${i + 1} ${i < stamps ? "filled" : ""}">${i < stamps ? "✓" : ""}</span>`,
    ).join("");
    message.textContent =
      stamps >= 6 ? "Parabéns! O 6º serviço é grátis para você." : "";
  };
  button.onclick = () => {
    const total = Number(
      document
        .getElementById("serviceTotal")
        .textContent.replace(/[^\d,]/g, "")
        .replace(".", "")
        .replace(",", ".") || 0,
    );
    if (total <= 0) {
      status.textContent =
        "Selecione pelo menos um serviço antes de continuar.";
      return;
    }
    if (stamps >= 6) {
      stamps = 0;
      status.textContent =
        "Novo cartão iniciado. Escolha os serviços para registrar a próxima visita.";
    } else if (stamps === 5) {
      stamps = 6;
      status.textContent =
        "Parabéns! Seu 6º serviço foi liberado gratuitamente.";
    } else {
      stamps++;
      status.textContent = "Pagamento de 40% confirmado! Horário reservado.";
    }
    localStorage.setItem(key, stamps);
    draw();
  };
  draw();
})();
(() => {
  const inlinePayment = document.querySelector(".payment-area"),
    calculator = document.querySelector(".calculator-box"),
    sourceButton = document.getElementById("payReservation");
  if (!inlinePayment || !calculator || !sourceButton) return;
  inlinePayment.style.display = "none";
  const open = document.createElement("button");
  open.id = "openPayment";
  open.className = "primary-button";
  open.type = "button";
  open.innerHTML = "Ir para pagamento <span>→</span>";
  calculator.querySelector(".calculator-total").appendChild(open);
  const screen = document.createElement("section");
  screen.id = "paymentScreen";
  screen.className = "payment-screen hidden";
  screen.innerHTML =
    '<button id="backToServices" class="back-link" type="button">← Voltar para os serviços</button><div class="payment-card"><div class="payment-header"><p class="eyebrow">PAGAMENTO SEGURO</p><h2>Finalize sua reserva</h2><p>Faça o pagamento de 40% via Pix para confirmar seu horário. O restante será pago pessoalmente na barbearia.</p></div><div class="payment-content"><div class="pix-image"><img src="pix-qrcode.jpeg" alt="QR Code para pagamento Pix"></div><div class="pix-details"><span class="pix-label">PAGUE COM PIX</span><h3>Escaneie o QR Code</h3><p>Abra o aplicativo do seu banco, escaneie o código e confirme o pagamento.</p><div class="pix-key"><span>Chave Pix</span><strong>092.985.462-46</strong><button id="copyPix" type="button">Copiar chave</button></div><div class="payment-summary"><div><span>Serviços</span><strong id="screenFull">R$ 0,00</strong></div><div><span>Você paga agora (40%)</span><strong id="screenDeposit">R$ 0,00</strong></div><div><span>Restante na barbearia</span><strong id="screenBalance">R$ 0,00</strong></div></div><button id="confirmPix" class="primary-button confirm-payment" type="button">Já fiz o pagamento <span>✓</span></button><p id="pixStatus" class="payment-status"></p></div></div></div>';
  document.getElementById("contactsView").appendChild(screen);
  const money = (value) =>
      value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }),
    total = () =>
      Number(
        document
          .getElementById("serviceTotal")
          .textContent.replace(/[^\d,]/g, "")
          .replace(".", "")
          .replace(",", ".") || 0,
      ),
    showPayment = () => {
      const value = total();
      if (!value) {
        alert("Selecione pelo menos um serviço antes de ir para o pagamento.");
        return;
      }
      document.querySelector(".topbar").classList.add("hidden");
      document.querySelector(".site-hero").classList.add("hidden");
      document.querySelector(".prices-section").classList.add("hidden");
      document.querySelector(".agenda-section").classList.add("hidden");
      document.getElementById("myCard")?.classList.add("hidden");
      calculator.classList.add("hidden");
      screen.classList.remove("hidden");
      document.getElementById("screenFull").textContent = money(value);
      document.getElementById("screenDeposit").textContent = money(value * 0.4);
      document.getElementById("screenBalance").textContent = money(value * 0.6);
      window.scrollTo(0, 0);
    };
  open.onclick = showPayment;
  sourceButton.onclick = showPayment;
  document.getElementById("backToServices").onclick = () => {
    screen.classList.add("hidden");
    document.querySelector(".topbar").classList.remove("hidden");
    document.querySelector(".site-hero").classList.remove("hidden");
    document.querySelector(".prices-section").classList.remove("hidden");
    document.querySelector(".agenda-section").classList.remove("hidden");
    document.getElementById("myCard")?.classList.remove("hidden");
    calculator.classList.remove("hidden");
  };
  document.getElementById("copyPix").onclick = async () => {
    const key = document.querySelector(".pix-key strong")?.textContent || "";
    await navigator.clipboard?.writeText(key);
    document.getElementById("copyPix").textContent = "Chave copiada ✓";
  };
  document.getElementById("confirmPix").onclick = () => {
    let count = Number(localStorage.getItem("blue_blade_loyalty_stamps") || 0);
    count = count >= 6 ? 0 : count + 1;
    localStorage.setItem("blue_blade_loyalty_stamps", count);
    document.getElementById("pixStatus").textContent =
      "Pagamento registrado! Seu horário foi reservado.";
    document.getElementById("confirmPix").disabled = true;
  };
})();
document
  .querySelector(".pix-image img")
  ?.setAttribute("src", "pix-qrcode-only.png");
(() => {
  const screen = document.getElementById("paymentScreen"),
    card = document.querySelector(".loyalty-card"),
    button = document.getElementById("confirmPix");
  if (!screen || !card || !button) return;
  const details = screen.querySelector(".pix-details");
  details.appendChild(card);
  button.innerHTML = "Confirmar pagamento recebido <span>✓</span>";
  const draw = () => {
    const count = Number(
        localStorage.getItem("blue_blade_loyalty_stamps") || 0,
      ),
      overlay = document.getElementById("stampOverlay"),
      message = document.getElementById("loyaltyMessage");
    if (!overlay) return;
    overlay.innerHTML = Array.from(
      { length: 6 },
      (_, i) =>
        `<span class="stamp stamp-${i + 1} ${i < count ? "filled" : ""}">${i < count ? "✓" : ""}</span>`,
    ).join("");
    message.textContent =
      count >= 6 ? "Parabéns! O 6º serviço é grátis para você." : "";
  };
  button.addEventListener("click", () => {
    draw();
    document.getElementById("pixStatus").textContent =
      "Pagamento confirmado. Uma assinatura foi adicionada ao seu cartão fidelidade.";
  });
  draw();
})();
(() => {
  const adminEmail = "guilherme.consilva8754@gmail.com",
    adminPassword = "530319Ok",
    usersKey = "blue_blade_users";
  const users = () => {
    try {
      const v = JSON.parse(localStorage.getItem(usersKey) || "[]");
      return Array.isArray(v)
        ? v.filter((u) => u && typeof u === "object" && u.email)
        : [];
    } catch (e) {
      return [];
    }
  };
  const saveUsers = (list) =>
    localStorage.setItem(usersKey, JSON.stringify(list));
  const migrate = () => {
    let old = null;
    try {
      old = getAccount();
    } catch (e) {}
    const list = users().sort((a, b) => {
      const aCreated = Date.parse(a.created_at || "") || Number.MAX_SAFE_INTEGER;
      const bCreated = Date.parse(b.created_at || "") || Number.MAX_SAFE_INTEGER;
      return aCreated - bCreated || customerIdentity(a).localeCompare(customerIdentity(b));
    });
    if (old && !list.some((user) => user.email === old.email)) {
      list.push({
        ...old,
        stamps: Number(localStorage.getItem("blue_blade_loyalty_stamps") || 0),
      });
      saveUsers(list);
    }
  };
  migrate();
  const form = document.getElementById("authForm");
  if (form) {
    const replacement = form.cloneNode(true);
    form.replaceWith(replacement);
    replacement.onsubmit = (event) => {
      event.preventDefault();
      const email = document.getElementById("email").value.trim().toLowerCase(),
        phone = document.getElementById("loginPhone").value.trim(),
        name = document.getElementById("userName").value.trim(),
        creating = !document
          .getElementById("nameField")
          .classList.contains("hidden");
      let list = users();
      if (!email || phone.replace(/\D/g, "").length < 8 || (creating && !name))
        return (document.getElementById("authMessage").textContent =
          "Informe nome, e-mail e telefone válidos.");
      if (creating) {
        if (list.some((user) => user.email === email))
          return (document.getElementById("authMessage").textContent =
            "Este e-mail já está cadastrado.");
        const user = { name, email, phone, stamps: 0 };
        list.push(user);
        saveUsers(list);
        localStorage.setItem("blue_blade_account", JSON.stringify(user));
      } else {
        const user = list.find(
          (item) => item.email === email && item.phone === phone,
        );
        if (!user)
          return (document.getElementById("authMessage").textContent =
            "E-mail ou telefone não encontrados.");
        localStorage.setItem("blue_blade_account", JSON.stringify(user));
      }
      localStorage.setItem("blue_blade_session", "1");
      openApp();
    };
  }
  const adminButton = document.createElement("button");
  adminButton.className = "admin-access";
  adminButton.type = "button";
  adminButton.textContent = "Área administrativa";
  document.querySelector(".auth-card")?.appendChild(adminButton);
  const adminView = document.createElement("section");
  adminView.id = "adminView";
  adminView.className = "admin-view hidden";
  adminView.innerHTML =
    '<header class="topbar"><a class="logo" href="#">✦ <span>BLUE BLADE ADMIN</span></a><button id="adminExit" class="logout-button" type="button">Sair da área admin</button></header><main class="admin-content"><p class="eyebrow">PAINEL RESTRITO</p><h1>Cartões de fidelidade</h1><p class="muted">Somente você pode adicionar assinaturas aos cartões dos clientes.</p><div id="adminUsers" class="admin-users"></div></main>';
  document.body.appendChild(adminView);
  const renderAdmin = () => {
    migrate();
    const list = users().sort((a, b) => {
      const aCreated = Date.parse(a.created_at || "") || Number.MAX_SAFE_INTEGER;
      const bCreated = Date.parse(b.created_at || "") || Number.MAX_SAFE_INTEGER;
      return aCreated - bCreated || customerIdentity(a).localeCompare(customerIdentity(b));
    });
    document.getElementById("adminUsers").innerHTML = list.length
      ? list
          .map((user) => {
            const count = Math.min(6, Number(user.stamps || 0));
            return `<article class="admin-user-card" data-id="${safe(customerIdentity(user))}"><div class="admin-user-head"><div class="avatar">${(user.name || user.email || "?")[0].toUpperCase()}</div><div><h3>${user.name || "Cliente"}</h3><p>${user.email}<br>${user.phone || "Telefone não informado"}</p></div></div><div class="admin-stamps">${Array.from({ length: 6 }, (_, i) => `<span class="admin-stamp ${i < count ? "filled" : ""}">${i < count ? "✓" : i === 5 ? "GRÁTIS" : ""}</span>`).join("")}</div><div class="admin-card-footer"><span>${count}/6 assinaturas</span><button class="primary-button admin-sign" data-id="${safe(customerIdentity(user))}" type="button">Adicionar assinatura</button></div></article>`;
          })
          .join("")
      : '<div class="empty-state"><h3>Nenhum cliente cadastrado</h3><p>Os novos cadastros aparecerão aqui.</p></div>';
  };
  const showAdmin = () => {
    const email = prompt("E-mail do administrador:");
    const password = prompt("Senha do administrador:");
    if (
      email?.trim().toLowerCase() !== adminEmail ||
      password !== adminPassword
    ) {
      alert("Acesso administrativo negado.");
      return;
    }
    document.getElementById("authView").classList.add("hidden");
    document.getElementById("contactsView").classList.add("hidden");
    adminView.classList.remove("hidden");
    renderAdmin();
  };
  adminButton.onclick = showAdmin;
  const topAdmin = document.createElement("button");
  topAdmin.className = "logout-button";
  topAdmin.type = "button";
  topAdmin.textContent = "Admin";
  document.querySelector(".user-menu")?.appendChild(topAdmin);
  topAdmin.onclick = showAdmin;
  adminView.addEventListener("click", (event) => {
    const button = event.target.closest(".admin-sign");
    if (!button) return;
    const list = users(),
      user = list.find((item) => customerIdentity(item) === button.dataset.id);
    user.stamps = Math.min(6, Number(user.stamps || 0) + 1);
    saveUsers(list);
    if (getAccount()?.email === user.email)
      localStorage.setItem("blue_blade_loyalty_stamps", user.stamps);
    renderAdmin();
  });
  document.getElementById("adminExit").onclick = () => {
    adminView.classList.add("hidden");
    if (localStorage.getItem(sessionKey)) {
      document.getElementById("contactsView").classList.remove("hidden");
    } else {
      document.getElementById("authView").classList.remove("hidden");
    }
  };
})();
(() => {
  const adminUsers = document.getElementById("adminUsers");
  if (!adminUsers) return;
  const decorate = () =>
    adminUsers.querySelectorAll(".admin-user-card").forEach((card) => {
      if (card.querySelector(".admin-clear")) return;
      const source = card.querySelector(".admin-sign"),
        button = document.createElement("button");
      button.className = "outline-button admin-clear";
      button.type = "button";
      button.dataset.id = card.dataset.id || source.dataset.id;
      button.textContent = "Apagar assinaturas";
      card.querySelector(".admin-card-footer").appendChild(button);
    });
  new MutationObserver(decorate).observe(adminUsers, {
    childList: true,
    subtree: true,
  });
  adminUsers.addEventListener("click", (event) => {
    const button = event.target.closest(".admin-clear");
    if (!button || !confirm("Apagar todas as assinaturas deste cartão?"))
      return;
    const list = (function () {
        try {
          const v = JSON.parse(
            localStorage.getItem("blue_blade_users") || "[]",
          );
          return Array.isArray(v) ? v : [];
        } catch (e) {
          return [];
        }
      })(),
      user = list.find((item) => customerIdentity(item) === button.dataset.id);
    if (!user) return;
    user.stamps = 0;
    localStorage.setItem("blue_blade_users", JSON.stringify(list));
    const current = getAccount();
    if (current?.email === user.email)
      localStorage.setItem("blue_blade_loyalty_stamps", "0");
    const sign = button.closest(".admin-user-card")?.querySelector(".admin-sign");
    sign?.click();
  });
})();

(() => {
  const screen = document.getElementById("paymentScreen");
  if (!screen) return;
  const headerText = screen.querySelector(".payment-header p:not(.eyebrow)");
  const label = screen.querySelector(".pix-label");
  const title = screen.querySelector(".pix-details h3");
  const description = screen.querySelector(".pix-details > p");
  const pixKey = screen.querySelector(".pix-key");
  const confirmButton = document.getElementById("confirmPix");
  const status = document.getElementById("pixStatus");

  if (headerText)
    headerText.textContent =
      "Seu horario ja fica agendado. Escolha como deseja confirmar o atendimento.";
  if (label) label.textContent = "PAGAMENTO";
  if (title) title.textContent = "Pague";
  if (description)
    description.textContent =
      "Pague 40% para agendar o seu horario.";
  // Mantém somente a chave Pix; o QR Code permanece removido.
  if (confirmButton) {
    confirmButton.innerHTML =
      "Finalizar e agendar <span>✓</span>";
    confirmButton.addEventListener("click", () => {
      if (status)
        status.textContent =
          "Horario agendado! O pagamento sera feito no salao.";
    });
  }

  const todayButton = document.createElement("button");
  todayButton.type = "button";
  todayButton.className = "outline-button payment-today-button";
  todayButton.textContent = "Avisar que vou cortar hoje";
  todayButton.onclick = () => {
    const message = encodeURIComponent(
      "Ola! Vou cortar hoje na Blue Blade. Gostaria de avisar e confirmar meu atendimento.",
    );
    window.open(`https://wa.me/5594992270764?text=${message}`, "_blank");
  };
  confirmButton?.after(todayButton);

  const note = document.createElement("p");
  note.className = "payment-choice-note";
  note.textContent =
    "Se for cortar hoje, envie uma mensagem para (94) 99227-0764.";
  todayButton.after(note);
})();
document.getElementById("adminUsers")?.addEventListener("click", (event) => {
  const button = event.target.closest(".admin-clear");
  if (!button) return;
  setTimeout(() => {
    const list = (function () {
        try {
          const v = JSON.parse(
            localStorage.getItem("blue_blade_users") || "[]",
          );
          return Array.isArray(v) ? v : [];
        } catch (e) {
          return [];
        }
      })(),
      user = list.find((item) => customerIdentity(item) === button.dataset.id);
    if (!user) return;
    user.stamps = 0;
    localStorage.setItem("blue_blade_users", JSON.stringify(list));
    const card = button.closest(".admin-user-card");
    card?.querySelectorAll(".admin-stamp").forEach((stamp) => {
      stamp.classList.remove("filled");
      stamp.textContent = "";
    });
    const count = card?.querySelector(".admin-card-footer span");
    if (count) count.textContent = "0/6 assinaturas";
  }, 0);
});
(() => {
  const card = document.querySelector(".loyalty-card"),
    agenda = document.getElementById("agenda"),
    prices = document.getElementById("prices"),
    nav = document.querySelector(".site-nav");
  if (!card || !agenda || !prices) return;
  const section = document.createElement("section");
  section.id = "myCard";
  section.className = "my-card-section";
  section.innerHTML =
    '<div class="my-card-heading"><p class="eyebrow">FIDELIDADE BLUE BLADE</p><h2>Meu cartão</h2><p class="muted">Acompanhe suas assinaturas. Somente o administrador pode preencher os quadros.</p></div><div class="my-card-holder"></div>';
  section.querySelector(".my-card-holder").appendChild(card);
  agenda.parentNode.insertBefore(section, prices);
  if (nav && !nav.querySelector('[href="#myCard"]')) {
    const link = document.createElement("a");
    link.href = "#myCard";
    link.textContent = "Meu cartão";
    nav.appendChild(link);
  }
})();
(() => {
  const view = document.getElementById("contactsView"),
    overlay = document.getElementById("stampOverlay");
  if (!view || !overlay) return;
  const sync = () => {
    const current = getAccount(),
      list = (function () {
        try {
          const v = JSON.parse(
            localStorage.getItem("blue_blade_users") || "[]",
          );
          return Array.isArray(v) ? v : [];
        } catch (e) {
          return [];
        }
      })(),
      user = list.find((item) => item.email === current?.email),
      count = Number(user?.stamps || 0);
    localStorage.setItem("blue_blade_loyalty_stamps", count);
    overlay.innerHTML = Array.from(
      { length: 6 },
      (_, i) =>
        `<span class="stamp stamp-${i + 1} ${i < count ? "filled" : ""}">${i < count ? "✓" : ""}</span>`,
    ).join("");
    document.getElementById("loyaltyMessage").textContent =
      count >= 6 ? "Parabéns! O 6º serviço é grátis para você." : "";
  };
  new MutationObserver(sync).observe(view, {
    attributes: true,
    attributeFilter: ["class"],
  });
  document.getElementById("confirmPix")?.addEventListener("click", () => {
    const current = getAccount(),
      list = (function () {
        try {
          const v = JSON.parse(
            localStorage.getItem("blue_blade_users") || "[]",
          );
          return Array.isArray(v) ? v : [];
        } catch (e) {
          return [];
        }
      })(),
      user = list.find((item) => item.email === current?.email);
    if (user) {
      user.stamps = Number(
        localStorage.getItem("blue_blade_loyalty_stamps") || 0,
      );
      localStorage.setItem("blue_blade_users", JSON.stringify(list));
    }
  });
  sync();
})();
(() => {
  const overlay = document.getElementById("stampOverlay"),
    total = document.getElementById("serviceTotal"),
    screen = document.getElementById("paymentScreen"),
    confirmButton = document.getElementById("confirmPix");
  if (!overlay) return;
  const sync = () => {
    const current = getAccount(),
      list = (function () {
        try {
          const v = JSON.parse(
            localStorage.getItem("blue_blade_users") || "[]",
          );
          return Array.isArray(v) ? v : [];
        } catch (e) {
          return [];
        }
      })(),
      user = list.find((item) => item.email === current?.email),
      count = Math.min(6, Number(user?.stamps || 0));
    overlay.innerHTML = Array.from(
      { length: 6 },
      (_, i) =>
        `<span class="stamp stamp-${i + 1} ${i < count ? "filled" : ""}">${i < count ? "✓" : ""}</span>`,
    ).join("");
    document.getElementById("loyaltyMessage").textContent =
      count >= 6 ? "Parabéns! O 6º serviço é grátis para você." : "";
  };
  if (total)
    new MutationObserver(sync).observe(total, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  if (screen)
    new MutationObserver(sync).observe(screen, {
      attributes: true,
      attributeFilter: ["class"],
    });
  confirmButton?.addEventListener("click", () => setTimeout(sync, 0));
  sync();
})();
(() => {
  const overlay = document.getElementById("stampOverlay");
  if (!overlay) return;
  const sync = () => {
    const current = getAccount(),
      list = (function () {
        try {
          const v = JSON.parse(
            localStorage.getItem("blue_blade_users") || "[]",
          );
          return Array.isArray(v) ? v : [];
        } catch (e) {
          return [];
        }
      })(),
      user = list.find((item) => item.email === current?.email),
      count = Math.min(6, Number(user?.stamps || 0));
    overlay.innerHTML = Array.from(
      { length: 6 },
      (_, i) =>
        `<span class="stamp stamp-${i + 1} ${i < count ? "filled" : ""}">${i < count ? "✓" : ""}</span>`,
    ).join("");
    document.getElementById("loyaltyMessage").textContent =
      count >= 6 ? "Parabéns! O 6º serviço é grátis para você." : "";
  };
  window.addEventListener("storage", (event) => {
    if (event.key === "blue_blade_users" || event.key === "blue_blade_account")
      sync();
  });
  setInterval(sync, 1000);
  sync();
})();
(() => {
  const button = document.getElementById("confirmPix");
  if (!button) return;
  const clean = button.cloneNode(true);
  button.replaceWith(clean);
  clean.disabled = false;
  clean.onclick = () => {
    clean.disabled = true;
    clean.textContent = "Pagamento enviado para confirmação ✓";
    const status = document.getElementById("pixStatus");
    if (status)
      status.textContent =
        "Recebemos sua informação. Aguarde a confirmação do administrador para a assinatura do cartão.";
  };
})();
(() => {
  const adminUsers = document.getElementById("adminUsers");
  if (!adminUsers) return;
  const usersKey = "blue_blade_users",
    guestKey = "blue_blade_guest_stamps",
    getUsers = () => {
      try {
        const v = JSON.parse(localStorage.getItem(usersKey) || "[]");
        return Array.isArray(v) ? v : [];
      } catch (e) {
        return [];
      }
    },
    saveUsers = (list) => localStorage.setItem(usersKey, JSON.stringify(list));
  const decorate = () =>
    adminUsers.querySelectorAll(".admin-user-card").forEach((card) => {
      if (card.querySelector(".admin-guest-stamps")) return;
      const id = card.dataset.id || card.querySelector(".admin-sign")?.dataset.id;
      if (!id) return;
      const user = getUsers().find((item) => customerIdentity(item) === id) || {},
        count = Math.min(3, Number(user.guestStamps || 0));
      const row = document.createElement("div");
      row.className = "admin-guest-area";
      row.innerHTML = `<div class="admin-guest-title"><span>Assinaturas de convidados</span><strong>${count}/3</strong></div><div class="admin-guest-stamps">${Array.from({ length: 3 }, (_, i) => `<span class="admin-stamp ${i < count ? "filled" : ""}">${i < count ? "✓" : ""}</span>`).join("")}</div><button class="outline-button admin-guest-sign" data-id="${safe(customerIdentity(user))}" type="button">Adicionar convidado</button>`;
      card.querySelector(".admin-card-footer").before(row);
    });
  const observer = new MutationObserver(decorate);
  observer.observe(adminUsers, { childList: true, subtree: true });
  adminUsers.addEventListener("click", (event) => {
    const button = event.target.closest(".admin-guest-sign");
    if (button) {
      const list = getUsers(),
        user = list.find((item) => customerIdentity(item) === button.dataset.id);
      if (!user) return;
      user.guestStamps = Math.min(3, Number(user.guestStamps || 0) + 1);
      saveUsers(list);
      if (getAccount()?.email === user.email)
        localStorage.setItem(guestKey, String(user.guestStamps));
      const card = button.closest(".admin-user-card"),
        count = user.guestStamps;
      card.querySelector(".admin-guest-stamps").innerHTML = Array.from(
        { length: 3 },
        (_, i) =>
          `<span class="admin-stamp ${i < count ? "filled" : ""}">${i < count ? "✓" : ""}</span>`,
      ).join("");
      card.querySelector(".admin-guest-title strong").textContent =
        `${count}/3`;
      return;
    }
    const clear = event.target.closest(".admin-clear");
    if (clear) {
      setTimeout(() => {
        const list = getUsers(),
          user = list.find((item) => customerIdentity(item) === clear.dataset.id);
        if (!user) return;
        user.guestStamps = 0;
        saveUsers(list);
        const current = getAccount();
        if (current?.email === user.email) localStorage.setItem(guestKey, "0");
        const card = clear.closest(".admin-user-card");
        card
          ?.querySelector(".admin-guest-stamps")
          ?.querySelectorAll(".admin-stamp")
          .forEach((stamp) => {
            stamp.classList.remove("filled");
            stamp.textContent = "";
          });
        const count = card?.querySelector(".admin-guest-title strong");
        if (count) count.textContent = "0/3";
      }, 0);
    }
  });
  decorate();
})();
(() => {
  const adminUsers = document.getElementById("adminUsers");
  if (!adminUsers) return;
  adminUsers.addEventListener(
    "click",
    (event) => {
      const clear = event.target.closest(".admin-clear");
      if (!clear) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      const list = (function () {
          try {
            const v = JSON.parse(
              localStorage.getItem("blue_blade_users") || "[]",
            );
            return Array.isArray(v) ? v : [];
          } catch (e) {
            return [];
          }
        })(),
        user = list.find((item) => customerIdentity(item) === clear.dataset.id);
      if (!user) return;
      user.stamps = 0;
      user.guestStamps = 0;
      localStorage.setItem("blue_blade_users", JSON.stringify(list));
      const current = getAccount();
      if (current?.email === user.email) {
        localStorage.setItem("blue_blade_loyalty_stamps", "0");
        localStorage.setItem("blue_blade_guest_stamps", "0");
      }
      const card = clear.closest(".admin-user-card");
      card?.querySelectorAll(".admin-stamp").forEach((stamp) => {
        stamp.classList.remove("filled");
        stamp.textContent = "";
      });
      const mainCount = card?.querySelector(".admin-card-footer span");
      if (mainCount) mainCount.textContent = "0/6 assinaturas";
      const guestCount = card?.querySelector(".admin-guest-title strong");
      if (guestCount) guestCount.textContent = "0/3";
    },
    true,
  );
})();
(() => {
  const payment = document.getElementById("paymentScreen"),
    button = document.getElementById("confirmPix"),
    view = document.getElementById("contactsView");
  if (!payment || !button || !view) return;
  const times = [];
  for (let hour = 9; hour <= 12; hour++) {
    for (const minute of [0, 30]) {
      if (hour === 12 && minute > 30) continue;
      times.push(
        `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`,
      );
    }
  }
  for (let hour = 14; hour <= 18; hour++) {
    for (const minute of [0, 30]) {
      if (hour === 18 && minute > 0) continue;
      times.push(
        `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`,
      );
    }
  }
  times.push("18:20");
  const screen = document.createElement("section");
  screen.id = "scheduleScreen";
  screen.className = "schedule-screen hidden";
  screen.innerHTML = `<button id="backToPayment" class="back-link" type="button">← Voltar para o pagamento</button><div class="schedule-card"><div class="schedule-header"><p class="eyebrow">ESCOLHA SEU HORÁRIO</p><h2>Agende seu atendimento</h2><p>Selecione o dia e um horário disponível para finalizar sua reserva.</p></div><label class="schedule-date">Data do atendimento<input id="scheduleDate" type="date"></label><div class="schedule-period"><h3>Manhã <span>09:00 às 12:30</span></h3><div class="time-grid">${times
    .filter((time) => time < "13:00")
    .map(
      (time) =>
        `<button class="time-slot" type="button" data-time="${time}">${time}</button>`,
    )
    .join(
      "",
    )}</div></div><div class="schedule-period"><h3>Tarde <span>14:30 às 18:20</span></h3><div class="time-grid">${times
    .filter((time) => time >= "14:30")
    .map(
      (time) =>
        `<button class="time-slot" type="button" data-time="${time}">${time}</button>`,
    )
    .join(
      "",
    )}</div></div><p id="scheduleStatus" class="schedule-status"></p><button id="saveSchedule" class="primary-button schedule-submit" type="button">Confirmar horário <span>✓</span></button></div>`;
  view.appendChild(screen);
  const date = screen.querySelector("#scheduleDate"),
    status = screen.querySelector("#scheduleStatus");
  const scheduleEyebrow = screen.querySelector(".schedule-header .eyebrow");
  const scheduleTitle = screen.querySelector(".schedule-header h2");
  const scheduleDescription = screen.querySelector(
    ".schedule-header p:not(.eyebrow)",
  );
  const defaultScheduleHeader = {
    eyebrow: scheduleEyebrow.textContent,
    title: scheduleTitle.textContent,
    description: scheduleDescription.textContent,
  };
  date.min = new Date().toISOString().split("T")[0];
  screen.querySelectorAll(".time-slot").forEach(
    (slot) =>
      (slot.onclick = () => {
        screen
          .querySelectorAll(".time-slot")
          .forEach((item) => item.classList.remove("selected"));
        slot.classList.add("selected");
        screen.dataset.time = slot.dataset.time;
      }),
  );
  button.addEventListener("click", () => {
    const professional =
      document.querySelector("#paymentScreen .professional-option.selected")
        ?.dataset.professional || "guilherme";
    screen.dataset.professional = professional;
    screen.dataset.time = "";
    if (professional === "luan") {
      scheduleEyebrow.textContent = "AGENDA EXCLUSIVA DO LUAN";
      scheduleTitle.textContent = "Agende com Luan";
      scheduleDescription.textContent =
        "Escolha um horario disponivel somente na agenda do Luan.";
    } else {
      scheduleEyebrow.textContent = defaultScheduleHeader.eyebrow;
      scheduleTitle.textContent = "Agende com Guilherme";
      scheduleDescription.textContent = defaultScheduleHeader.description;
    }
    screen.querySelector("#saveSchedule").disabled = false;
    payment.classList.add("hidden");
    screen.classList.remove("hidden");
    window.scrollTo(0, 0);
  });
  screen.querySelector("#backToPayment").onclick = () => {
    screen.classList.add("hidden");
    payment.classList.remove("hidden");
    window.scrollTo(0, 0);
  };
  screen.querySelector("#saveSchedule").onclick = () => {
    const time = screen.dataset.time;
    if (!date.value || !time) {
      status.textContent = "Escolha a data e o horário para continuar.";
      return;
    }
    const booking = {
      date: date.value,
      time,
      email: (getAccount() || {}).email || "",
    };
    if (screen.dataset.professional !== "luan")
      localStorage.setItem("blue_blade_booking", JSON.stringify(booking));
    status.textContent = `Horário reservado: ${date.value.split("-").reverse().join("/")} às ${time}.`;
    screen.querySelector("#saveSchedule").disabled = true;
  };
})();
(() => {
  const screen = document.getElementById("scheduleScreen");
  if (!screen) return;
  const date = document.getElementById("scheduleDate"),
    status = document.getElementById("scheduleStatus"),
    save = document.getElementById("saveSchedule"),
    slots = [...screen.querySelectorAll(".time-slot")],
    key = () =>
      screen.dataset.professional === "luan"
        ? "blue_blade_bookings_luan"
        : "blue_blade_bookings";
  const getBookings = () => {
    let list = [];
    try {
      const v = JSON.parse(localStorage.getItem(key()) || "[]");
      list = Array.isArray(v) ? v : [];
    } catch (e) {}
    if (screen.dataset.professional !== "luan") {
      let old = null;
      try {
        old = JSON.parse(localStorage.getItem("blue_blade_booking") || "null");
      } catch (e) {}
      if (
        old &&
        !list.some((item) => item.date === old.date && item.time === old.time)
      ) {
        list.push(old);
        localStorage.setItem(key(), JSON.stringify(list));
      }
    }
    return list;
  };
  const refresh = () => {
    const day = date.value,
      bookings = getBookings();
    slots.forEach((slot) => {
      const reserved = bookings.some(
        (item) => item.date === day && item.time === slot.dataset.time,
      );
      slot.disabled = reserved;
      slot.classList.toggle("reserved", reserved);
      slot.classList.remove("selected");
      slot.innerHTML = `${slot.dataset.time}<small>${reserved ? "Reservado" : "Disponível"}</small>`;
      slot.title = reserved
        ? "Este horário já está reservado."
        : "Esse horário está disponível";
      slot.setAttribute(
        "aria-label",
        `${slot.dataset.time} — ${reserved ? "horário reservado" : "esse horário está disponível"}`,
      );
    });
    if (
      screen.dataset.time &&
      bookings.some(
        (item) => item.date === day && item.time === screen.dataset.time,
      )
    ) {
      screen.dataset.time = "";
      status.textContent =
        "O horário selecionado acabou de ser reservado. Escolha outro.";
    }
  };
  date.addEventListener("change", () => {
    screen.dataset.time = "";
    status.textContent = "";
    save.disabled = false;
    refresh();
  });
  slots.forEach((slot) =>
    slot.addEventListener("click", () => {
      status.textContent = "Esse horário está disponível.";
    }),
  );
  save.addEventListener("click", () => {
    const time = screen.dataset.time;
    if (!date.value || !time) return;
    const list = getBookings();
    if (list.some((item) => item.date === date.value && item.time === time)) {
      status.textContent =
        "Esse horário acabou de ser reservado por outro cliente.";
      refresh();
      return;
    }
    list.push({
      date: date.value,
      time,
      email: (getAccount() || {}).email || "",
      professional: screen.dataset.professional || "guilherme",
    });
    localStorage.setItem(key(), JSON.stringify(list));
    status.textContent = `Horário reservado: ${date.value.split("-").reverse().join("/")} às ${time}.`;
    refresh();
    save.disabled = true;
  });
  window.addEventListener("storage", (event) => {
    if (
      event.key === key() ||
      (screen.dataset.professional !== "luan" &&
        event.key === "blue_blade_booking")
    )
      refresh();
  });
  setInterval(refresh, 1000);
  refresh();
})();
(() => {
  const save = document.getElementById("saveSchedule"),
    screen = document.getElementById("scheduleScreen");
  if (!save || !screen) return;
  save.addEventListener("click", () => {
    const time = screen.dataset.time,
      date = document.getElementById("scheduleDate").value;
    if (!date || !time) return;
    const account = getAccount() || {},
      services =
        [...document.querySelectorAll(".selected-service")]
          .map((item) => item.textContent.replace("×", "").trim())
          .join(", ") || "Serviço selecionado";
    const selectedProfessional = document.querySelector(
      "#paymentScreen .professional-option.selected",
    )?.dataset.professional;
    const phone =
      selectedProfessional === "luan" ? "559492191957" : "5594992270764";
    const professionalName = selectedProfessional === "luan" ? "Luan" : "Guilherme";
    const message = `Olá, ${professionalName}! Novo agendamento na Blue Blade:%0A%0ACliente: ${account.name || "Não informado"}%0AE-mail: ${account.email || "Não informado"}%0ATelefone: ${account.phone || "Não informado"}%0AData: ${date.split("-").reverse().join("/")}%0AHorário: ${time}%0AServiço(s): ${services}`;
    const whatsappUrl = `https://wa.me/${phone}?text=${message}`;
    window.open(whatsappUrl, "_blank", "noopener,noreferrer");
  });
})();

/* O administrador e os clientes usam a mesma tabela de cadastros. A conta do
   administrador nunca deve aparecer como um cartão de fidelidade. */
(() => {
  const adminEmail = "guilherme.consilva8754@gmail.com";
  const adminUsers = document.getElementById("adminUsers");
  if (!adminUsers) return;

  const hideAdminCard = () => {
    adminUsers.querySelectorAll(".admin-user-card").forEach((card) => {
      const email = card
        .querySelector(".admin-user-head p")
        ?.innerHTML.split("<br>")[0]
        .replace(/<[^>]+>/g, "")
        .trim()
        .toLowerCase();
      card.hidden = email === adminEmail;
    });

    const visibleCards = [
      ...adminUsers.querySelectorAll(".admin-user-card"),
    ].some((card) => !card.hidden);
    const empty = adminUsers.querySelector(".empty-state");
    if (!visibleCards && !empty) {
      adminUsers.insertAdjacentHTML(
        "beforeend",
        '<div class="empty-state admin-no-customers"><h3>Nenhum cliente cadastrado</h3><p>Quando um cliente criar a conta, o cartão aparecerá aqui automaticamente.</p></div>',
      );
    }
    if (visibleCards && empty?.classList.contains("admin-no-customers"))
      empty.remove();
  };

  new MutationObserver(hideAdminCard).observe(adminUsers, {
    childList: true,
    subtree: true,
  });
  hideAdminCard();

  const config = window.SUPABASE_CONFIG || {};
  const configured =
    /^https:\/\//i.test(String(config.url || "")) &&
    String(config.anonKey || "").length > 10 &&
    !String(config.anonKey).includes("COLE_AQUI");
  const notice = document.createElement("p");
  notice.className = "admin-sync-notice";
  notice.textContent = configured
    ? "Sincronização ativa: novos cadastros aparecerão aqui automaticamente."
    : "Sincronização entre aparelhos desativada. Configure o Supabase para receber clientes de outros celulares ou computadores.";
  adminUsers.parentElement.insertBefore(notice, adminUsers);
})();

/* Aviso automático pelo WhatsApp Cloud API; o link wa.me acima continua como fallback. */
(() => {
  const save = document.getElementById("saveSchedule");
  const screen = document.getElementById("scheduleScreen");
  if (!save || !screen) return;
  save.addEventListener("click", async () => {
    const base = window.SUPABASE_CONFIG?.url || "";
    const endpoint =
      window.BLUE_BLADE_WHATSAPP_API_URL ||
      (/^https:\/\//i.test(base) && !base.includes("COLE_AQUI")
        ? `${base.replace(/\/$/, "")}/functions/v1/whatsapp-send`
        : "");
    await new Promise((resolve) => setTimeout(resolve, 0));
    const date = document.getElementById("scheduleDate")?.value;
    const time = screen.dataset.time;
    if (!endpoint || !date || !time || !save.disabled) return;
    let account = {};
    try {
      account = JSON.parse(localStorage.getItem("blue_blade_account") || "{}");
    } catch (_) {}
    const services =
      [...document.querySelectorAll(".selected-service")]
        .map((item) => item.textContent.replace("×", "").trim())
        .filter(Boolean)
        .join(", ") || "Serviço selecionado";
    let accessToken = "";
    try {
      accessToken =
        (await window.blueBladeSupabase?.auth.getSession())?.data?.session
          ?.access_token || "";
    } catch (_) {}
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: window.SUPABASE_CONFIG?.anonKey || "",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          customer: account,
          booking: { date, time, services },
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok)
        throw new Error(result.error || "Falha ao enviar aviso.");
      const status = document.getElementById("scheduleStatus");
      if (status)
        status.textContent += result.customerSent
          ? " Avisos enviados pelo WhatsApp."
          : " Aviso enviado para a barbearia pelo WhatsApp.";
    } catch (error) {
      console.warn("WhatsApp Cloud API:", error.message || error);
    }
  });
})();

/* Seleção do profissional e dos dados Pix na tela de pagamento. */
(() => {
  const screen = document.getElementById("paymentScreen");
  if (!screen) return;

  const content = screen.querySelector(".payment-content");
  const image = screen.querySelector(".pix-image");
  const details = screen.querySelector(".pix-details");
  const pixKey = screen.querySelector(".pix-key");
  const pixTitle = details?.querySelector("h3");
  const pixDescription = details?.querySelector(":scope > p");
  const confirmButton = screen.querySelector("#confirmPix");
  const status = screen.querySelector("#pixStatus");
  if (!content || !image || !details || !pixKey || !confirmButton) return;

  content.insertAdjacentHTML(
    "beforebegin",
    `<div class="professional-picker" role="group" aria-label="Escolha o barbeiro">
      <p class="eyebrow">ESCOLHA COM QUEM VAI PAGAR</p>
      <div class="professional-options">
        <button class="professional-option" type="button" data-professional="luan" aria-pressed="false">
          <img src="luan.jpg" alt="Luan, usando camisa cinza clara">
          <span><strong>Luan</strong><small>Ver dados de pagamento</small></span>
        </button>
        <button class="professional-option" type="button" data-professional="guilherme" aria-pressed="false">
          <img src="guilherme.jpg" alt="Guilherme, usando camisa preta">
          <span><strong>Guilherme</strong><small>Ver dados de pagamento</small></span>
        </button>
      </div>
      <p class="professional-hint">Escolha um barbeiro para ver os dados Pix correspondentes.</p>
    </div>`,
  );

  image.hidden = true;
  pixKey.hidden = true;
  confirmButton.disabled = true;
  confirmButton.title = "Escolha um barbeiro para continuar";

  screen.querySelectorAll(".professional-option").forEach((option) => {
    option.addEventListener("click", () => {
      const isGuilherme = option.dataset.professional === "guilherme";
      screen.querySelectorAll(".professional-option").forEach((item) => {
        const selected = item === option;
        item.classList.toggle("selected", selected);
        item.setAttribute("aria-pressed", String(selected));
      });

      image.hidden = true;
      pixKey.hidden = !isGuilherme;
      confirmButton.disabled = false;
      confirmButton.title = "";
      if (pixTitle)
        pixTitle.textContent = isGuilherme
          ? "Pague via Pix para Guilherme"
          : "Pagamento Pix do Luan em breve";
      if (pixDescription)
        pixDescription.textContent = isGuilherme
          ? "Copie a chave Pix abaixo para pagar ao Guilherme."
          : "A chave Pix do Luan será cadastrada depois. Você ainda pode continuar para agendar com ele pelo WhatsApp.";
      if (status) status.textContent = "";
      const contactNote = screen.querySelector(".payment-choice-note");
      if (contactNote)
        contactNote.textContent = isGuilherme
          ? "Se for cortar hoje, envie uma mensagem para (94) 99227-0764."
          : "Se for cortar hoje, envie uma mensagem para 94 9219-1957.";
    });
  });
})();

(() => {
  const adminUsers = document.getElementById("adminUsers");
  if (!adminUsers) return;

  const addDeleteButtons = () => {
    adminUsers.querySelectorAll(".admin-user-card").forEach((card) => {
      if (card.querySelector(".admin-delete-card")) return;
      const source = card.querySelector(".admin-sign");
      if (!source) return;
      const button = document.createElement("button");
      button.className = "outline-button admin-delete-card";
      button.type = "button";
      button.dataset.id = card.dataset.id || source.dataset.id;
      button.textContent = "Excluir cartão";
      card.querySelector(".admin-card-footer")?.appendChild(button);
    });
  };

  new MutationObserver(addDeleteButtons).observe(adminUsers, {
    childList: true,
    subtree: true,
  });
  addDeleteButtons();

  adminUsers.addEventListener("click", async (event) => {
    const button = event.target.closest?.(".admin-delete-card");
    if (!button) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!confirm("Tem certeza que deseja excluir este cartão?")) return;

    const list = (() => {
      try {
        const value = JSON.parse(localStorage.getItem("blue_blade_users") || "[]");
        return Array.isArray(value) ? value : [];
      } catch (_) {
        return [];
      }
    })();
    const user = list.find((item) => customerIdentity(item) === button.dataset.id);
    if (!user) return;

    button.disabled = true;
    try {
      const deleteCustomer = window.blueBladeSync?.deleteCustomer;
      if (!deleteCustomer)
        throw new Error("Sincronização com o Supabase indisponível.");
      const sync = window.blueBladeSync;
      sync?.pause?.();
      try {
        await deleteCustomer(user);
      } finally {
        sync?.resume?.();
      }
      const email = String(user.email || "").toLowerCase();
      const nextUsers = list.filter(
        (item) => customerIdentity(item) !== button.dataset.id &&
          String(item.email || "").toLowerCase() !== email,
      );
      localStorage.setItem("blue_blade_users", JSON.stringify(nextUsers));
      let account = null;
      try {
        account = JSON.parse(localStorage.getItem("blue_blade_account") || "null");
      } catch (_) {}
      if (account && String(account.email || "").toLowerCase() === email) {
        localStorage.removeItem("blue_blade_account");
        localStorage.removeItem("blue_blade_loyalty_stamps");
        localStorage.removeItem("blue_blade_guest_stamps");
      }
      button.closest(".admin-user-card")?.remove();
      window.dispatchEvent(
        new CustomEvent("blueblade:customers-updated", {
          detail: nextUsers,
        }),
      );
    } catch (error) {
      button.disabled = false;
      alert(error?.message || "Não foi possível excluir o cartão.");
    }
  });
})();

(() => {
  const button = document.getElementById("confirmPix");
  if (!button) return;

  button.addEventListener("click", () => {
    let account = {};
    try {
      account = getAccount() || {};
    } catch (_) {}

    const services =
      [...document.querySelectorAll(".selected-service")]
        .map((item) => item.textContent.replace("×", "").trim())
        .filter(Boolean)
        .join(", ") || "Serviço selecionado";
    const total = document.getElementById("screenFull")?.textContent || "R$ 0,00";
    const deposit =
      document.getElementById("screenDeposit")?.textContent || "R$ 0,00";
    const customerName = account.name || "Não informado";
    const email = account.email || "Não informado";
    const phone = account.phone || "Não informado";
    const body = [
      `Cliente ${customerName} enviou confirmação de pagamento.`,
      `E-mail: ${email}`,
      `Telefone: ${phone}`,
      `Serviços: ${services}`,
      `Valor total: ${total}`,
      `Entrada: ${deposit}`,
    ].join("\n");

    fetch("https://ntfy.sh/blueblade-pagamentos-guilherme8754", {
      method: "POST",
      headers: {
        Title: "Novo Pagamento - Blue Blade",
        Priority: "high",
        Tags: "money_with_wings,scissors",
      },
      body,
    }).catch((error) => {
      console.warn("Notificação ntfy não enviada:", error);
    });
  });
})();

/* As mutações administrativas aguardam a confirmação do Supabase antes de
   permitir qualquer leitura automática novamente. */
(() => {
  const adminUsers = document.getElementById("adminUsers");
  if (!adminUsers) return;
  const getUsers = () => {
    try {
      const value = JSON.parse(
        localStorage.getItem("blue_blade_users") || "[]",
      );
      return Array.isArray(value) ? value : [];
    } catch (_) {
      return [];
    }
  };
  const saveUsers = (list) =>
    localStorage.setItem("blue_blade_users", JSON.stringify(list));
  const updateCard = (button, user) => {
    const card = button.closest(".admin-user-card");
    if (!card) return;
    const mainCount = card.querySelector(".admin-card-footer span");
    if (mainCount)
      mainCount.textContent = `${Math.min(6, Number(user.stamps || 0))}/6 assinaturas`;
    const guestCount = card.querySelector(".admin-guest-title strong");
    if (guestCount)
      guestCount.textContent = `${Math.min(3, Number(user.guestStamps || 0))}/3`;
  };
  const persist = async (button, user) => {
    button.disabled = true;
    try {
      const persistCustomer =
        window.blueBladeSync?.updateCustomerStamps ||
        window.blueBladeSync?.persistCustomer;
      if (!persistCustomer)
        throw new Error("Sincronização com o Supabase indisponível.");
      const saved = await persistCustomer(user);
      if (saved) Object.assign(user, saved);
      saveUsers(
        getUsers().map((item) =>
          customerIdentity(item) === customerIdentity(user) ? user : item,
        ),
      );
      updateCard(button, user);
    } catch (error) {
      alert(
        error?.message || "Não foi possível salvar a alteração no Supabase.",
      );
    } finally {
      button.disabled = false;
    }
  };
  document.addEventListener(
    "click",
    (event) => {
      const button = event.target.closest?.(
        "#adminUsers .admin-sign, #adminUsers .admin-guest-sign, #adminUsers .admin-clear",
      );
      if (!button) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (
        button.classList.contains("admin-clear") &&
        !confirm("Apagar todas as assinaturas deste cartão?")
      )
        return;
      const list = getUsers();
      const user = list.find((item) => customerIdentity(item) === button.dataset.id);
      if (!user) return;
      if (button.classList.contains("admin-clear")) {
        user.stamps = 0;
        user.guestStamps = 0;
      } else if (button.classList.contains("admin-guest-sign"))
        user.guestStamps = Math.min(3, Number(user.guestStamps || 0) + 1);
      else user.stamps = Math.min(6, Number(user.stamps || 0) + 1);
      saveUsers(list);
      if (getAccount()?.email === user.email) {
        localStorage.setItem(
          "blue_blade_loyalty_stamps",
          String(user.stamps || 0),
        );
        localStorage.setItem(
          "blue_blade_guest_stamps",
          String(user.guestStamps || 0),
        );
      }
      persist(button, user);
    },
    true,
  );
})();
(() => {
  const save = document.getElementById("saveSchedule"),
    date = document.getElementById("scheduleDate"),
    status = document.getElementById("scheduleStatus");
  if (!save || !date || !status) return;
  save.addEventListener("click", () =>
    setTimeout(() => {
      if (save.disabled && date.value)
        status.textContent = `Horário reservado: ${date.value.split("-").reverse().join("/")} — aviso enviado para o WhatsApp.`;
    }, 0),
  );
})();
/* Supabase Auth integration. */
(() => {
  if (!window.supabase || !document.getElementById("authForm")) return;
  const adminEmail = "guilherme.consilva8754@gmail.com";
  const cfg = window.SUPABASE_CONFIG || {};
  const validUrl =
    /^https:\/\//i.test(String(cfg.url || "")) &&
    !String(cfg.url).includes("COLE_AQUI")
      ? cfg.url
      : "https://cfwyqkunvwjjwpgocnri.supabase.co";
  const validKey =
    String(cfg.anonKey || "").length > 10 &&
    !String(cfg.anonKey).includes("COLE_AQUI")
      ? cfg.anonKey
      : "sb_publishable_M87qz3SzctEt9C-1wErJrg_zKvOgFq1";
  const sb =
    window.blueBladeSupabase ||
    window.supabase.createClient(validUrl, validKey);
  const form = document.getElementById("authForm");
  const passwordField = document.createElement("label");
  passwordField.className = "field";
  passwordField.innerHTML =
    'Senha<input id="authPassword" type="password" minlength="6" autocomplete="current-password" required placeholder="Mínimo de 6 caracteres">';
  form.querySelector("#loginPhone").closest(".field").after(passwordField);
  const users = () => {
    try {
      const list = JSON.parse(localStorage.getItem("blue_blade_users") || "[]");
      return Array.isArray(list) ? list : [];
    } catch (e) {
      return [];
    }
  };
  const saveUser = (user) => {
    const list = users().filter((item) => item.email !== user.email);
    list.push(user);
    localStorage.setItem("blue_blade_users", JSON.stringify(list));
    localStorage.setItem(accountKey, JSON.stringify(user));
  };
  const syncCustomer = async (authUser, name, phone) => {
    const remote = await window.blueBladeSync?.pullCustomer?.(authUser);
    const previous =
      remote ||
      users().find((item) => item.id === authUser.id) ||
      users().find((item) => item.email === authUser.email.toLowerCase()) ||
      {};
    const user = {
      id: authUser.id || previous.id,
      name: name || authUser.user_metadata?.name || previous.name || "",
      email: authUser.email.toLowerCase(),
      phone: phone || authUser.user_metadata?.phone || previous.phone || "",
      stamps: Number(previous.stamps || 0),
      guestStamps: Number(previous.guestStamps || 0),
    };
    saveUser(user);
    if (user.email !== adminEmail) {
      await window.blueBladeSync?.saveCustomer?.(user);
    }
    return user;
  };
  form.onsubmit = async (event) => {
    event.preventDefault();
    const email = $("email").value.trim().toLowerCase(),
      phone = $("loginPhone").value.trim(),
      name = $("userName").value.trim(),
      password = $("authPassword").value,
      creating = !$("nameField").classList.contains("hidden");
    if (!email || password.length < 6 || (creating && !name)) {
      $("authMessage").textContent = creating
        ? "Informe nome, e-mail, telefone e uma senha com 6 caracteres."
        : "Informe e-mail e senha válidos.";
      return;
    }
    $("authMessage").textContent = "Conectando...";
    try {
      const response = creating
        ? await sb.auth.signUp({
            email,
            password,
            options: { data: { name, phone } },
          })
        : await sb.auth.signInWithPassword({ email, password });
      if (response.error) throw response.error;
      if (!response.data.user)
        throw new Error("Não foi possível criar a conta.");
      if (!response.data.session) {
        $("authMessage").textContent =
          "Conta criada. Confirme o e-mail recebido para entrar.";
        return;
      }
      const user = await syncCustomer(response.data.user, name, phone);
      localStorage.setItem(sessionKey, "1");
      $("authMessage").textContent = "";
      openApp();
      if (user.email === adminEmail)
        localStorage.setItem("blue_blade_admin_auth", "1");
    } catch (error) {
      $("authMessage").textContent =
        error?.message || "Não foi possível concluir o acesso.";
    }
  };
  $("logoutButton").onclick = async () => {
    await sb.auth.signOut();
    localStorage.removeItem(sessionKey);
    localStorage.removeItem(accountKey);
    show("contactsView", false);
    show("authView", true);
  };
  sb.auth.getSession().then(async ({ data }) => {
    if (!data.session?.user) return;
    try {
      const user = await syncCustomer(data.session.user);
      localStorage.setItem(sessionKey, "1");
      localStorage.setItem(accountKey, JSON.stringify(user));
      openApp();
    } catch (error) {
      $("authMessage").textContent =
        error?.message || "Não foi possível recuperar a sessão.";
    }
  });
})();

/* Mantém o painel administrativo e o cartão do cliente ligados ao banco. */
(() => {
  const adminEmail = "guilherme.consilva8754@gmail.com";
  const adminUsers = document.getElementById("adminUsers");
  const adminView = document.getElementById("adminView");
  let adminLoadError = "";
  const usersFromCache = () => {
    try {
      const list = JSON.parse(localStorage.getItem("blue_blade_users") || "[]");
      return Array.isArray(list) ? list : [];
    } catch (e) {
      return [];
    }
  };
  const renderRemoteAdmin = (remoteUsers) => {
    if (!adminUsers) return;
    const remote = new Map(
      (remoteUsers || [])
        .filter((user) => user?.email)
        .map((user) => [user.email.toLowerCase(), user]),
    );
    const local = usersFromCache();
    const merged = local.map(
      (user) => remote.get(String(user.email || "").toLowerCase()) || user,
    );
    (remoteUsers || []).forEach((user) => {
      if (
        user?.email &&
        !merged.some(
          (item) =>
            String(item.email || "").toLowerCase() === user.email.toLowerCase(),
        )
      )
        merged.push(user);
    });
    const visible = merged
      .filter((user) => String(user.email || "").toLowerCase() !== adminEmail)
      .sort((a, b) => {
        const aCreated = Date.parse(a.created_at || "") || Number.MAX_SAFE_INTEGER;
        const bCreated = Date.parse(b.created_at || "") || Number.MAX_SAFE_INTEGER;
        return aCreated - bCreated || customerIdentity(a).localeCompare(customerIdentity(b));
      });
    adminUsers.innerHTML = visible.length
      ? visible
          .map((user) => {
            const count = Math.min(6, Number(user.stamps || 0));
            return `<article class="admin-user-card" data-id="${safe(customerIdentity(user))}"><div class="admin-user-head"><div class="avatar">${(user.name || user.email || "?")[0].toUpperCase()}</div><div><h3>${safe(user.name || "Cliente")}</h3><p>${safe(user.email)}<br>${safe(user.phone || "Telefone não informado")}</p></div></div><div class="admin-stamps">${Array.from({ length: 6 }, (_, i) => `<span class="admin-stamp ${i < count ? "filled" : ""}">${i < count ? "✓" : i === 5 ? "GRÁTIS" : ""}</span>`).join("")}</div><div class="admin-card-footer"><span>${count}/6 assinaturas</span><button class="primary-button admin-sign" data-id="${safe(customerIdentity(user))}" type="button">Adicionar assinatura</button></div></article>`;
          })
          .join("")
      : '<div class="empty-state"><h3>Nenhum cliente cadastrado</h3><p>Os novos cadastros aparecerão aqui.</p></div>';
  };
  window.addEventListener("blueblade:customers-updated", (event) => {
    if (!adminView || !adminView.classList.contains("hidden"))
      renderRemoteAdmin(event.detail);
  });
  window.setInterval(() => {
    if (
      !adminView ||
      adminView.classList.contains("hidden") ||
      !window.blueBladeSync?.pullCustomers
    )
      return;
    window.blueBladeSync.pullCustomers().catch((error) => {
      const message = error.message || String(error);
      if (message === adminLoadError) return;
      adminLoadError = message;
      window.alert(
        `Não foi possível carregar os clientes do Supabase: ${message}`,
      );
      window.setTimeout(() => {
        adminLoadError = "";
      }, 1500);
    });
  }, 3000);
  const refreshCard = (user) => {
    const overlay = document.getElementById("stampOverlay");
    const message = document.getElementById("loyaltyMessage");
    if (!overlay || !user) return;
    const count = Math.min(6, Number(user.stamps || 0));
    overlay.innerHTML = Array.from(
      { length: 6 },
      (_, i) =>
        `<span class="stamp stamp-${i + 1} ${i < count ? "filled" : ""}">${i < count ? "✓" : ""}</span>`,
    ).join("");
    if (message)
      message.textContent =
        count >= 6 ? "Parabéns! O 6º serviço é grátis para você." : "";
  };
  window.addEventListener("blueblade:customer-updated", (event) =>
    refreshCard(event.detail),
  );
  window.setInterval(() => {
    if (
      document.getElementById("myCard") &&
      window.blueBladeSync?.refreshCurrentCustomer
    )
      window.blueBladeSync.refreshCurrentCustomer().catch(() => {});
  }, 2500);
})();

/* Aviso automático pelo WhatsApp Cloud API; o link wa.me continua como fallback. */
(() => {
  const save = document.getElementById("saveSchedule");
  const screen = document.getElementById("scheduleScreen");
  if (!save || !screen) return;
  save.addEventListener("click", async () => {
    const base = window.SUPABASE_CONFIG?.url || "";
    const endpoint =
      window.BLUE_BLADE_WHATSAPP_API_URL ||
      (/^https:\/\//i.test(base) && !base.includes("COLE_AQUI")
        ? `${base.replace(/\/$/, "")}/functions/v1/whatsapp-send`
        : "");
    await new Promise((resolve) => setTimeout(resolve, 0));
    const date = document.getElementById("scheduleDate")?.value;
    const time = screen.dataset.time;
    if (!endpoint || !date || !time || !save.disabled) return;
    let account = {};
    try {
      account = JSON.parse(localStorage.getItem("blue_blade_account") || "{}");
    } catch (_) {}
    const services =
      [...document.querySelectorAll(".selected-service")]
        .map((item) => item.textContent.replace("×", "").trim())
        .filter(Boolean)
        .join(", ") || "Serviço selecionado";
    let accessToken = "";
    try {
      accessToken =
        (await window.blueBladeSupabase?.auth.getSession())?.data?.session
          ?.access_token || "";
    } catch (_) {}
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: window.SUPABASE_CONFIG?.anonKey || "",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          customer: account,
          booking: { date, time, services },
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok)
        throw new Error(result.error || "Falha ao enviar aviso.");
      const status = document.getElementById("scheduleStatus");
      if (status)
        status.textContent += result.customerSent
          ? " Avisos enviados pelo WhatsApp."
          : " Aviso enviado para a barbearia pelo WhatsApp.";
    } catch (error) {
      console.warn("WhatsApp Cloud API:", error.message || error);
    }
  });
})();
