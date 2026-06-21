import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";

import {
    getAuth,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";
import {
    getFirestore,
    collection,
    addDoc,
    getDocs,
    doc,
    getDoc,
    setDoc,
    serverTimestamp,
    updateDoc,
    deleteDoc
} from "https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyAmvsDQbyyNm7ED9OCPny9CNrn9t_mV-j0",
    authDomain: "vestibular-5459b.firebaseapp.com",
    projectId: "vestibular-5459b",
    storageBucket: "vestibular-5459b.firebasestorage.app",
    messagingSenderId: "692562646928",
    appId: "1:692562646928:web:654762b6037173c9ac8515"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

let currentUserData = null;
let isLoginMode = true;
let isLoadingData = false;

const loginScreen = document.getElementById("login-screen");
const dashboardScreen = document.getElementById("dashboard-screen");
const adminElements = document.querySelectorAll(".admin-only");
const authError = document.getElementById("auth-error");
const authSuccess = document.getElementById("auth-success");
const pageStatus = document.getElementById("page-status");
const filtroMateria = document.getElementById("filtro-materia");

const toggleLogin = document.getElementById("toggle-login");
const toggleRegister = document.getElementById("toggle-register");
const groupName = document.getElementById("group-name");
const groupRole = document.getElementById("group-role");
const groupMateria = document.getElementById("group-materia");
const regRole = document.getElementById("reg-role");
const btnAuth = document.getElementById("btn-auth");
const authForm = document.getElementById("auth-form");

const btnLogout = document.getElementById("btn-logout");
const btnRefresh = document.getElementById("btn-refresh");

const listAvisos = document.getElementById("lista-avisos");
const listEventos = document.getElementById("lista-eventos");
const listMateriais = document.getElementById("lista-materiais");

const countAvisos = document.getElementById("count-avisos");
const countEventos = document.getElementById("count-eventos");
const countMateriais = document.getElementById("count-materiais");

const btnAddAviso = document.getElementById("btn-add-aviso");
const btnAddEvento = document.getElementById("btn-add-evento");
const btnAddMaterial = document.getElementById("btn-add-material");

const groupPoloAluno = document.getElementById("group-polo-aluno");
const groupPoloProf = document.getElementById("group-polo-prof");
const regPoloAluno = document.getElementById("reg-polo-aluno");
const profPoloArea = document.getElementById("prof-polo-area");
const filtroPoloProf = document.getElementById("filtro-polo-prof");
const userPoloBadge = document.getElementById("user-polo-badge");

function normalize(value) {
    return (value ?? "").toString().trim();
}

function setAuthMessage(type, message) {
    authError.style.display = "none";
    authSuccess.style.display = "none";

    if (!message) return;

    if (type === "error") {
        authError.textContent = message;
        authError.style.display = "block";
    } else {
        authSuccess.textContent = message;
        authSuccess.style.display = "block";
    }
}

function setPageStatus(message, visible = true) {
    pageStatus.textContent = message || "";
    pageStatus.classList.toggle("visible", visible && Boolean(message));
}

function setBusy(button, busy, label) {
    if (!button) return;
    button.disabled = !!busy;
    if (label) button.dataset.originalLabel = button.dataset.originalLabel || button.textContent;
    if (busy) {
        button.textContent = label || "Processando...";
    } else if (button.dataset.originalLabel) {
        button.textContent = button.dataset.originalLabel;
    }
}

function clearNode(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
}

function emptyState(text) {
    const li = document.createElement("li");
    li.className = "empty-state";
    li.textContent = text;
    return li;
}

function loadingState(text = "Carregando conteúdo...") {
    const li = document.createElement("li");
    li.className = "loading-state";
    li.innerHTML = '<span class="spinner" aria-hidden="true"></span><span></span>';
    li.lastElementChild.textContent = text;
    return li;
}

function formatDate(value) {
    if (!value) return "Data não informada";
    if (typeof value === "string" && value.includes("-") && value.length >= 10) {
        const [yyyy, mm, dd] = value.slice(0, 10).split("-");
        return `${dd}/${mm}/${yyyy}`;
    }
    if (value?.toDate) {
        const d = value.toDate();
        return new Intl.DateTimeFormat("pt-BR").format(d);
    }
    return value.toString();
}

function safeUrl(url) {
    try {
        const parsed = new URL(url);
        return ["http:", "https:"].includes(parsed.protocol) ? parsed.href : null;
    } catch {
        return null;
    }
}

function renderChip(text, accent = true) {
    const span = document.createElement("span");
    span.className = `chip ${accent ? "chip-accent" : "chip-neutral"}`;
    span.textContent = text;
    return span;
}

function renderListItem(titleText, materiaText, extraNodes = []) {
    const li = document.createElement("li");
    li.className = "list-item";

    const content = document.createElement("div");
    content.className = "content";
    content.textContent = titleText;

    const meta = document.createElement("div");
    meta.className = "meta";
    meta.appendChild(renderChip(materiaText));
    extraNodes.forEach((node) => meta.appendChild(node));

    li.appendChild(content);
    li.appendChild(meta);
    return li;
}

function getMateriaAlvo() {
    if (currentUserData?.role === "professor") return currentUserData.materia;
    return filtroMateria.value;
}

function applyAuthUI() {
    const isProfessor = currentUserData?.role === "professor";

    document.getElementById("user-role-badge").textContent = `Perfil: ${currentUserData?.role || "aluno"}`;
    const materiaBadge = document.getElementById("user-materia-badge");

    if (isProfessor) {
        userPoloBadge.style.display = "inline-flex";
        userPoloBadge.textContent = `Polos: ${currentUserData.polos ? currentUserData.polos.join(", ") : "Nenhum"}`;
        filtroPoloProf.innerHTML = "";
        if (currentUserData.polos) {
            currentUserData.polos.forEach(p => {
                const opt = document.createElement("option");
                opt.value = p;
                opt.textContent = p;
                filtroPoloProf.appendChild(opt);
            });
        }
        profPoloArea.style.display = "flex";
    } else {
        userPoloBadge.style.display = "inline-flex";
        userPoloBadge.textContent = `Polo: ${currentUserData?.polo || "Não definido"}`;
        profPoloArea.style.display = "none";
    }

    if (isProfessor && currentUserData.materia) {
        materiaBadge.style.display = "inline-flex";
        materiaBadge.textContent = `Matéria: ${currentUserData.materia}`;
        document.getElementById("aluno-filter-area").style.display = "none";
        adminElements.forEach((el) => (el.style.display = "grid"));
    } else {
        materiaBadge.style.display = "none";
        document.getElementById("aluno-filter-area").style.display = "flex";
        adminElements.forEach((el) => (el.style.display = "none"));
    }
}

function updateCounters({ avisos, eventos, materiais }) {
    countAvisos.textContent = String(avisos.length);
    countEventos.textContent = String(eventos.length);
    countMateriais.textContent = String(materiais.length);
}

function sortByDateDesc(items, getter) {
    return [...items].sort((a, b) => {
        const da = getter(a);
        const db = getter(b);
        return db - da;
    });
}

function createAdminButtons(item, collectionName) {
    const div = document.createElement("div");
    div.style.display = "flex";
    div.style.gap = "8px";
    div.style.marginTop = "8px";

    const editBtn = document.createElement("button");
    editBtn.textContent = "Editar";
    editBtn.className = "ghost-btn";
    editBtn.style.padding = "4px 10px";
    editBtn.style.fontSize = "0.8rem";
    editBtn.addEventListener("click", async () => {
        const now = Date.now();
        const created = item.createdAt?.toMillis?.() || now;
        if ((now - created) > 15 * 60 * 1000) {
            alert("O tempo limite de 15 minutos para edição já expirou.");
            return;
        }

        let updates = {};
        if (collectionName === "avisos") {
            const novoTexto = prompt("Editar aviso:", item.texto);
            if (novoTexto === null || !novoTexto.trim()) return;
            updates.texto = novoTexto.trim();
        } else if (collectionName === "eventos") {
            const novaDesc = prompt("Editar descrição do evento:", item.descricao);
            if (novaDesc === null || !novaDesc.trim()) return;
            const novaData = prompt("Editar data (AAAA-MM-DD):", item.data);
            if (novaData === null || !novaData.trim()) return;
            updates.descricao = novaDesc.trim();
            updates.data = novaData.trim();
        } else if (collectionName === "materiais") {
            const novoTitulo = prompt("Editar título do material:", item.titulo);
            if (novoTitulo === null || !novoTitulo.trim()) return;
            const novoLink = prompt("Editar link (URL):", item.link);
            if (novoLink === null || !novoLink.trim()) return;
            const validLink = safeUrl(novoLink.trim());
            if (!validLink) {
                alert("Informe uma URL válida com http ou https.");
                return;
            }
            updates.titulo = novoTitulo.trim();
            updates.link = validLink;
        }

        try {
            setPageStatus("Atualizando postagem...");
            await updateDoc(doc(db, collectionName, item.id), updates);
            await carregarDados();
        } catch (error) {
            console.error(error);
            setPageStatus("Não foi possível atualizar a postagem.");
        }
    });

    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "Excluir";
    deleteBtn.className = "danger-btn";
    deleteBtn.style.padding = "4px 10px";
    deleteBtn.style.fontSize = "0.8rem";
    deleteBtn.addEventListener("click", async () => {
        if (!confirm("Tem certeza que deseja remover permanentemente esta postagem?")) return;
        try {
            setPageStatus("Excluindo postagem...");
            await deleteDoc(doc(db, collectionName, item.id));
            await carregarDados();
        } catch (error) {
            console.error(error);
            setPageStatus("Não foi possível excluir a postagem.");
        }
    });

    div.appendChild(editBtn);
    div.appendChild(deleteBtn);
    return div;
}

async function carregarDados() {
    if (!currentUserData) return;

    if (isLoadingData) return;
    isLoadingData = true;
    setPageStatus("Atualizando conteúdo do painel...");
    clearNode(listAvisos);
    clearNode(listEventos);
    clearNode(listMateriais);
    listAvisos.appendChild(loadingState("Carregando avisos..."));
    listEventos.appendChild(loadingState("Carregando eventos..."));
    listMateriais.appendChild(loadingState("Carregando materiais..."));

    try {
        const materiaAlvo = getMateriaAlvo();
        const poloAlvo = currentUserData.role === "professor" ? filtroPoloProf.value : currentUserData.polo;

        const [avisosSnap, eventosSnap, materiaisSnap] = await Promise.all([
            getDocs(collection(db, "avisos")),
            getDocs(collection(db, "eventos")),
            getDocs(collection(db, "materiais"))
        ]);

        let avisos = avisosSnap.docs.map((snapshot) => ({ id: snapshot.id, ...snapshot.data() }));
        let eventos = eventosSnap.docs.map((snapshot) => ({ id: snapshot.id, ...snapshot.data() }));
        let materiais = materiaisSnap.docs.map((snapshot) => ({ id: snapshot.id, ...snapshot.data() }));

        if (poloAlvo) {
            avisos = avisos.filter((item) => item.polo === poloAlvo);
            eventos = eventos.filter((item) => item.polo === poloAlvo);
            materiais = materiais.filter((item) => item.polo === poloAlvo);
        }

        if (materiaAlvo && materiaAlvo !== "Todos") {
            avisos = avisos.filter((item) => item.materia === materiaAlvo);
            eventos = eventos.filter((item) => item.materia === materiaAlvo);
            materiais = materiais.filter((item) => item.materia === materiaAlvo);
        }

        avisos = sortByDateDesc(avisos, (item) => item.createdAt?.toMillis?.() ?? 0);
        eventos = sortByDateDesc(eventos, (item) => {
            if (item.data) {
                const parsed = new Date(`${item.data}T00:00:00`);
                return Number.isNaN(parsed.getTime()) ? 0 : parsed.getTime();
            }
            return item.createdAt?.toMillis?.() ?? 0;
        });
        materiais = sortByDateDesc(materiais, (item) => item.createdAt?.toMillis?.() ?? 0);

        clearNode(listAvisos);
        clearNode(listEventos);
        clearNode(listMateriais);

        updateCounters({ avisos, eventos, materiais });

        if (!avisos.length) listAvisos.appendChild(emptyState("Nenhum aviso disponível para esta matéria."));
        avisos.forEach((item) => {
            const text = normalize(item.texto) || "Aviso sem texto.";
            const li = renderListItem(text, normalize(item.materia) || "Sem matéria");
            if (currentUserData?.role === "professor") {
                li.appendChild(createAdminButtons(item, "avisos"));
            }
            listAvisos.appendChild(li);
        });

        if (!eventos.length) listEventos.appendChild(emptyState("Nenhum evento encontrado para esta matéria."));
        eventos.forEach((item) => {
            const data = formatDate(item.data);
            const descricao = normalize(item.descricao) || "Evento sem descrição.";
            const li = document.createElement("li");
            li.className = "list-item";

            const content = document.createElement("div");
            content.className = "content";
            content.innerHTML = `<strong>${data}</strong> — `;
            const span = document.createElement("span");
            span.textContent = descricao;
            content.appendChild(span);

            const meta = document.createElement("div");
            meta.className = "meta";
            meta.appendChild(renderChip(normalize(item.materia) || "Sem matéria"));
            li.appendChild(content);
            li.appendChild(meta);

            if (currentUserData?.role === "professor") {
                li.appendChild(createAdminButtons(item, "eventos"));
            }

            listEventos.appendChild(li);
        });

        if (!materiais.length) listMateriais.appendChild(emptyState("Nenhum material disponível para esta matéria."));
        materiais.forEach((item) => {
            const titulo = normalize(item.titulo) || "Material sem título";
            const materia = normalize(item.materia) || "Sem matéria";
            const url = safeUrl(normalize(item.link));
            const li = document.createElement("li");
            li.className = "list-item";

            const content = document.createElement("div");
            content.className = "content";

            if (url) {
                const a = document.createElement("a");
                a.className = "item-link";
                a.href = url;
                a.target = "_blank";
                a.rel = "noopener noreferrer";
                a.textContent = `📄 ${titulo}`;
                content.appendChild(a);
            } else {
                content.textContent = `📄 ${titulo}`;
            }

            const meta = document.createElement("div");
            meta.className = "meta";
            meta.appendChild(renderChip(materia));
            if (!url) meta.appendChild(renderChip("Link inválido", false));

            li.appendChild(content);
            li.appendChild(meta);

            if (currentUserData?.role === "professor") {
                li.appendChild(createAdminButtons(item, "materiais"));
            }

            listMateriais.appendChild(li);
        });

        setPageStatus(`Conteúdo atualizado.`);
    } catch (error) {
        console.error(error);
        clearNode(listAvisos);
        clearNode(listEventos);
        clearNode(listMateriais);
        listAvisos.appendChild(emptyState("Não foi possível carregar os avisos."));
        listEventos.appendChild(emptyState("Não foi possível carregar os eventos."));
        listMateriais.appendChild(emptyState("Não foi possível carregar os materiais."));
        setPageStatus("Falha ao carregar dados. Verifique as permissões do Firestore.");
    } finally {
        isLoadingData = false;
    }
}

toggleRegister.addEventListener("click", () => {
    isLoginMode = false;
    toggleRegister.classList.add("active");
    toggleLogin.classList.remove("active");
    toggleRegister.setAttribute("aria-pressed", "true");
    toggleLogin.setAttribute("aria-pressed", "false");
    groupName.style.display = "grid";
    groupRole.style.display = "grid";
    groupMateria.style.display = regRole.value === "professor" ? "grid" : "none";
    groupPoloAluno.style.display = regRole.value === "aluno" ? "grid" : "none";
    groupPoloProf.style.display = regRole.value === "professor" ? "grid" : "none";
    btnAuth.textContent = "Criar conta";
    document.getElementById("password").autocomplete = "new-password";
    setAuthMessage(null, "");
});

toggleLogin.addEventListener("click", () => {
    isLoginMode = true;
    toggleLogin.classList.add("active");
    toggleRegister.classList.remove("active");
    toggleLogin.setAttribute("aria-pressed", "true");
    toggleRegister.setAttribute("aria-pressed", "false");
    groupName.style.display = "none";
    groupRole.style.display = "none";
    groupMateria.style.display = "none";
    groupPoloAluno.style.display = "none";
    groupPoloProf.style.display = "none";
    btnAuth.textContent = "Entrar";
    document.getElementById("password").autocomplete = "current-password";
    setAuthMessage(null, "");
});

regRole.addEventListener("change", () => {
    groupMateria.style.display = regRole.value === "professor" ? "grid" : "none";
    groupPoloAluno.style.display = regRole.value === "aluno" ? "grid" : "none";
    groupPoloProf.style.display = regRole.value === "professor" ? "grid" : "none";
});

authForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = normalize(document.getElementById("email").value);
    const pass = normalize(document.getElementById("password").value);
    const nome = normalize(document.getElementById("nome").value);
    const role = regRole.value;
    const materia = document.getElementById("reg-materia").value;

    setAuthMessage(null, "");
    if (!email || !pass) {
        setAuthMessage("error", "Preencha e-mail e senha.");
        return;
    }

    try {
        setBusy(btnAuth, true, isLoginMode ? "Entrando..." : "Criando conta...");

        if (isLoginMode) {
            await signInWithEmailAndPassword(auth, email, pass);
            setAuthMessage("success", "Login realizado com sucesso.");
        } else {
            if (!nome) throw new Error("O campo nome é obrigatório.");

            let polo = null;
            let polos = [];
            if (role === "aluno") {
                polo = regPoloAluno.value;
            } else if (role === "professor") {
                const checkboxes = document.querySelectorAll('#reg-polo-prof input[type="checkbox"]:checked');
                polos = Array.from(checkboxes).map(cb => cb.value);
                if (polos.length === 0) throw new Error("Selecione ao menos um polo de atuação.");
            }

            const userCredential = await createUserWithEmailAndPassword(auth, email, pass);
            const user = userCredential.user;

            await setDoc(doc(db, "usuarios", user.uid), {
                nome,
                email,
                role,
                materia: role === "professor" ? materia : null,
                polo: role === "aluno" ? polo : null,
                polos: role === "professor" ? polos : null
            });

            setAuthMessage("success", "Conta criada com sucesso.");
        }
    } catch (error) {
        const friendly = error?.code === "auth/email-already-in-use"
            ? "Este e-mail já está em uso."
            : error?.code === "auth/invalid-email"
                ? "E-mail inválido."
                : error?.code === "auth/weak-password"
                    ? "A senha deve ter pelo menos 6 caracteres."
                    : error?.message || "Não foi possível concluir a operação.";
        setAuthMessage("error", friendly);
    } finally {
        setBusy(btnAuth, false);
    }
});

btnLogout.addEventListener("click", async () => {
    try {
        await signOut(auth);
    } catch (error) {
        console.error(error);
        setPageStatus("Não foi possível sair da conta.");
    }
});

btnRefresh.addEventListener("click", () => carregarDados());
filtroMateria.addEventListener("change", () => carregarDados());
filtroPoloProf.addEventListener("change", () => carregarDados());

async function ensureUserProfile(user) {
    const userRef = doc(db, "usuarios", user.uid);
    const userDoc = await getDoc(userRef);

    if (userDoc.exists()) {
        return userDoc.data();
    }

    const fallback = {
        nome: user.displayName || "Estudante",
        email: user.email || "",
        role: "aluno",
        materia: null,
        polo: "Polo Nova Iguaçu",
        polos: null
    };

    await setDoc(userRef, fallback, { merge: true });
    return fallback;
}

onAuthStateChanged(auth, async (user) => {
    if (!user) {
        currentUserData = null;
        loginScreen.style.display = "grid";
        dashboardScreen.style.display = "none";
        setAuthMessage(null, "");
        setPageStatus("");
        return;
    }

    loginScreen.style.display = "none";
    dashboardScreen.style.display = "block";

    try {
        setPageStatus("Carregando seu perfil...");
        currentUserData = await ensureUserProfile(user);

        document.getElementById("user-greeting").textContent = `Olá, ${currentUserData.nome || "usuário"}!`;
        document.getElementById("user-email-display").textContent = user.email || currentUserData.email || "";
        document.getElementById("user-role-badge").textContent = `Perfil: ${currentUserData.role || "aluno"}`;

        applyAuthUI();
        await carregarDados();
    } catch (error) {
        console.error(error);
        setPageStatus("Falha ao carregar o perfil do usuário.");
    }
});

document.getElementById("form-avisos").addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!currentUserData?.materia) return;

    const input = document.getElementById("novo-aviso");
    const texto = normalize(input.value);
    if (!texto) return;

    try {
        setBusy(btnAddAviso, true, "Salvando...");
        await addDoc(collection(db, "avisos"), {
            texto,
            materia: currentUserData.materia,
            polo: filtroPoloProf.value,
            createdAt: serverTimestamp()
        });
        input.value = "";
        setPageStatus("Aviso publicado com sucesso.");
        await carregarDados();
    } catch (error) {
        console.error(error);
        setPageStatus("Não foi possível publicar o aviso.");
    } finally {
        setBusy(btnAddAviso, false);
    }
});

document.getElementById("form-eventos").addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!currentUserData?.materia) return;

    const data = document.getElementById("data-evento");
    const desc = document.getElementById("desc-evento");
    const dataValue = normalize(data.value);
    const descricao = normalize(desc.value);

    if (!dataValue || !descricao) return;

    try {
        setBusy(btnAddEvento, true, "Salvando...");
        await addDoc(collection(db, "eventos"), {
            data: dataValue,
            descricao,
            materia: currentUserData.materia,
            polo: filtroPoloProf.value,
            createdAt: serverTimestamp()
        });
        data.value = "";
        desc.value = "";
        setPageStatus("Evento publicado com sucesso.");
        await carregarDados();
    } catch (error) {
        console.error(error);
        setPageStatus("Não foi possível publicar o evento.");
    } finally {
        setBusy(btnAddEvento, false);
    }
});

document.getElementById("form-materiais").addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!currentUserData?.materia) return;

    const titulo = document.getElementById("titulo-material");
    const link = document.getElementById("link-material");
    const tituloValue = normalize(titulo.value);
    const linkValue = normalize(link.value);

    if (!tituloValue || !linkValue) return;

    const validLink = safeUrl(linkValue);
    if (!validLink) {
        setPageStatus("Informe uma URL válida com http ou https.");
        return;
    }

    try {
        setBusy(btnAddMaterial, true, "Salvando...");
        await addDoc(collection(db, "materiais"), {
            titulo: tituloValue,
            link: validLink,
            materia: currentUserData.materia,
            polo: filtroPoloProf.value,
            createdAt: serverTimestamp()
        });
        titulo.value = "";
        link.value = "";
        setPageStatus("Material publicado com sucesso.");
        await carregarDados();
    } catch (error) {
        console.error(error);
        setPageStatus("Não foi possível publicar o material.");
    } finally {
        setBusy(btnAddMaterial, false);
    }
});

/* ==========================================================================
   LOGICA PWA - INSTALACAO COMO APP
   ========================================================================== */
let deferredPrompt;
const installButtons = document.querySelectorAll(".btn-install");

// O navegador dispara este evento se a pagina preencher todos os requisitos de PWA
window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e;
    // Mostra todos os botoes de instalacao escondidos no HTML
    installButtons.forEach(btn => btn.style.display = "inline-flex");
});

installButtons.forEach(btn => {
    btn.addEventListener("click", async () => {
        if (!deferredPrompt) return;
        
        // Dispara o prompt nativo do sistema operacional (Android, iOS, Windows, Mac)
        deferredPrompt.prompt();
        
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === "accepted") {
            // Se o usuario aceitou instalar, esconde os botoes da interface
            installButtons.forEach(b => b.style.display = "none");
        }
        deferredPrompt = null;
    });
});

// Oculta os botoes caso o app ja tenha sido instalado com sucesso
window.addEventListener("appinstalled", () => {
    installButtons.forEach(btn => btn.style.display = "none");
    deferredPrompt = null;
    console.log("Portal São Judas Tadeu instalado com sucesso!");
});

// Registro do Service Worker obrigatório para PWA
if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("sw.js")
            .then(reg => console.log("Service Worker ativo e registrado!", reg.scope))
            .catch(err => console.error("Falha ao registrar Service Worker:", err));
    });
}