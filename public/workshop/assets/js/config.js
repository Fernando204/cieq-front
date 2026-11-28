/*
 * Workshop Mercado Equestre 2026 — configuração da página
 * ---------------------------------------------------------------
 * Data e horário aparecem no topo da página e na inscrição.
 * O link do grupo do WhatsApp NÃO fica aqui: ele fica no servidor,
 * no back-end do CIEQ (workshop.community-link em application.properties)
 * e só é entregue depois que a inscrição é salva.
 */
window.WS_CONFIG = {
  /* Texto da data, do jeito que deve aparecer na página.
   * Ex.: "10 de dezembro de 2026 (quinta-feira)". Vazio = "A confirmar". */
  DATA_TEXTO: "10 de dezembro, quinta",

  /* Texto do horário. Ex.: "19h às 21h (horário de Brasília)". Vazio = "A confirmar". */
  HORARIO_TEXTO: "20h (Brasília)",

  /* Data e hora de início, para a contagem regressiva (horário de Brasília).
   * Formato: "2026-12-10T19:00:00-03:00". Vazio = sem contagem regressiva. */
  INICIO_ISO: "2026-12-10T20:00:00-03:00",

  /* Para onde a pessoa vai depois de se inscrever: "whatsapp" ou "instagram".
   * Muda os textos e o botão da página. O link em si fica no back-end (workshop.community-link). */
  COMUNIDADE: "whatsapp",

  /* Endereço do back-end do CIEQ (o mesmo da plataforma). Recebe as inscrições em
   * POST /workshop/registrations e, para ADM, lista todas em GET (página inscricoes.html).
   * Em produção troque o endereço público da API abaixo, ex. "https://api.cieq.com.br".
   * Em testes no computador usa o MESMO nome da página (localhost ou 127.0.0.1) na porta 8083:
   * para o navegador, localhost e 127.0.0.1 são sites diferentes, e o cookie de login
   * não seria guardado (o login "passa", mas a lista volta sem sessão). */
  API_URL: /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)
    ? location.protocol + "//" + location.hostname + ":8083"
    : "https://api.cieq.com.br",

  /* Segundos até abrir o grupo do WhatsApp sozinho, depois da inscrição. */
  REDIRECIONAR_EM: 4,

  /* true = versão de demonstração (não grava, não redireciona). Deixe false no site. */
  MODO_PREVIA: false,

  /* false oculta a marca ESALQ em toda a página. */
  MOSTRAR_ESALQ: true
};
