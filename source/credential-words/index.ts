import type { CredentialLocale, Words } from "@sharadox/credential-web-library/credential-words/type";

/**
 * Every word of the credential pieces, in English and European Portuguese: Title Case for titles, headings, labels and
 * buttons (Portuguese with its small words in lowercase), sentences for descriptions and notifications. `{name}`
 * marks a value `say` puts in. Nothing here names a company.
 *
 * @example
 * say(CREDENTIAL_WORDS.vault.add, "pt"); // "Adicionar Cofre"
 */
export const CREDENTIAL_WORDS = {
  common: {
    edit: { en: "Edit", pt: "Editar" },
    save: { en: "Save", pt: "Guardar" },
    saving: { en: "Saving…", pt: "A guardar…" },
    saved: { en: "Saved.", pt: "Guardado." },
    cancel: { en: "Cancel", pt: "Cancelar" },
    close: { en: "Close", pt: "Fechar" },
    copy: { en: "Copy {name}", pt: "Copiar {name}" },
    copied: { en: "Copied. Clears in {seconds} s.", pt: "Copiado. Limpa-se em {seconds} s." },
    copiedShort: { en: "Copied.", pt: "Copiado." },
    copyFailed: { en: "Couldn't copy. Please try again.", pt: "Não foi possível copiar. Tente novamente." },
    show: { en: "Show {name}", pt: "Mostrar {name}" },
    hide: { en: "Hide {name}", pt: "Ocultar {name}" },
    download: { en: "Download {name}", pt: "Transferir {name}" },
    failed: { en: "Something went wrong. Please try again.", pt: "Algo correu mal. Tente novamente." },
    actions: { en: "Actions", pt: "Ações" },
    sortBy: { en: "Sort By", pt: "Ordenar por" },
    ascending: { en: "Ascending", pt: "Ascendente" },
    descending: { en: "Descending", pt: "Descendente" },
    decrease: { en: "Decrease", pt: "Diminuir" },
    increase: { en: "Increase", pt: "Aumentar" },
  },
  kind: {
    login: { en: "Login", pt: "Início de Sessão" },
    note: { en: "Note", pt: "Nota" },
    card: { en: "Card", pt: "Cartão" },
    identity: { en: "Identity", pt: "Identidade" },
  },
  vault: {
    title: { en: "Vaults", pt: "Cofres" },
    description: {
      en: "Safe places for your items. Each vault is end-to-end encrypted and can be shared on its own.",
      pt: "Lugares seguros para os seus itens. Cada cofre é encriptado de ponta a ponta e pode ser partilhado à parte.",
    },
    all: { en: "All Items", pt: "Todos os Itens" },
    count: { en: "{count} items", pt: "{count} itens" },
    countOne: { en: "1 item", pt: "1 item" },
    add: { en: "Add Vault", pt: "Adicionar Cofre" },
    addTitle: { en: "Add a Vault", pt: "Adicionar um Cofre" },
    name: { en: "Name", pt: "Nome" },
    nameRequired: { en: "Give the vault a name.", pt: "Dê um nome ao cofre." },
    added: { en: "Vault added.", pt: "Cofre adicionado." },
    adding: { en: "Adding…", pt: "A adicionar…" },
    shared: { en: "Shared", pt: "Partilhado" },
    readOnly: { en: "Read Only", pt: "Só Leitura" },
    invitations: { en: "Invitations", pt: "Convites" },
    invitationsDescription: {
      en: "Vaults someone shared with you. Accept one to see what is in it.",
      pt: "Cofres que alguém partilhou consigo. Aceite um para ver o que tem.",
    },
    review: { en: "Review {name}", pt: "Rever {name}" },
    loading: { en: "Loading vaults…", pt: "A carregar cofres…" },
    imported: { en: "Imported", pt: "Importado" },
    own: { en: "Your Vaults", pt: "Os Seus Cofres" },
    sharedWithYou: { en: "Shared With You", pt: "Partilhados Consigo" },
    collapse: { en: "Collapse the Menu", pt: "Recolher o Menu" },
    expand: { en: "Expand the Menu", pt: "Expandir o Menu" },
  },
  table: {
    caption: { en: "Items", pt: "Itens" },
    loading: { en: "Loading items…", pt: "A carregar itens…" },
    search: { en: "Search", pt: "Pesquisar" },
    searchHint: {
      en: "Names, usernames, emails, addresses and notes.",
      pt: "Nomes, utilizadores, emails, endereços e notas.",
    },
    kind: { en: "Kind", pt: "Tipo" },
    name: { en: "Name", pt: "Nome" },
    summary: { en: "Details", pt: "Detalhes" },
    favorite: { en: "Favorite", pt: "Favorito" },
    vault: { en: "Vault", pt: "Cofre" },
    empty: { en: "No Items Yet", pt: "Ainda sem Itens" },
    emptyDescription: {
      en: "Add your first item, or bring everything from another password manager.",
      pt: "Adicione o primeiro item, ou traga tudo de outro gestor de palavras-passe.",
    },
    noMatch: { en: "Nothing Found", pt: "Nada Encontrado" },
    noMatchDescription: {
      en: "No item has every word you searched for.",
      pt: "Nenhum item tem todas as palavras que pesquisou.",
    },
    addItem: { en: "Add Item", pt: "Adicionar Item" },
    import: { en: "Import", pt: "Importar" },
    cardEnding: { en: "Ending in {digits}", pt: "Termina em {digits}" },
  },
  item: {
    back: { en: "Items", pt: "Itens" },
    details: { en: "Details", pt: "Detalhes" },
    detailsDescription: {
      en: "Everything this item keeps. Hidden values show only when you ask.",
      pt: "Tudo o que este item guarda. Os valores ocultos só aparecem quando pedir.",
    },
    history: { en: "Password History", pt: "Histórico de Palavras-passe" },
    historyDescription: {
      en: "The passwords this login used before, newest first.",
      pt: "As palavras-passe que este início de sessão usou antes, da mais recente para a mais antiga.",
    },
    historyEntry: { en: "Password Until {date}", pt: "Palavra-passe até {date}" },
    attachments: { en: "Attachments", pt: "Anexos" },
    attachmentsDescription: {
      en: "Small files kept inside this item, encrypted with it.",
      pt: "Pequenos ficheiros guardados dentro deste item, encriptados com ele.",
    },
    passkeys: { en: "Passkeys", pt: "Chaves de Acesso" },
    passkeysDescription: {
      en: "Passkeys this login signs in with, instead of its password.",
      pt: "Chaves de acesso com que este início de sessão entra, em vez da palavra-passe.",
    },
    created: { en: "Created {date}", pt: "Criado a {date}" },
    updated: { en: "Updated {date}", pt: "Atualizado a {date}" },
    inVault: { en: "In {vault}", pt: "Em {vault}" },
    trashed: { en: "In the Trash", pt: "No Lixo" },
    more: { en: "More Actions", pt: "Mais Ações" },
    tabs: { en: "Item {name}", pt: "Item {name}" },
    open: { en: "Open {address}", pt: "Abrir {address}" },
    move: { en: "Move", pt: "Mover" },
    moveTitle: { en: "Move to Another Vault", pt: "Mover para Outro Cofre" },
    moveDescription: {
      en: "Everyone who shares the vault you choose will be able to read this item.",
      pt: "Todos os que partilham o cofre que escolher poderão ler este item.",
    },
    moveTo: { en: "Vault", pt: "Cofre" },
    moveNone: {
      en: "There is no other vault you can write to.",
      pt: "Não há outro cofre em que possa escrever.",
    },
    moved: { en: "Moved to {vault}.", pt: "Movido para {vault}." },
    delete: { en: "Delete", pt: "Eliminar" },
    deleteTitle: { en: "Move to the Trash?", pt: "Mover para o Lixo?" },
    deleteDescription: {
      en: "The item goes to the trash, where you can restore it.",
      pt: "O item vai para o lixo, de onde o pode restaurar.",
    },
    deleteConfirm: { en: "Move to Trash", pt: "Mover para o Lixo" },
    deleted: { en: "Moved to the trash.", pt: "Movido para o lixo." },
    restore: { en: "Restore", pt: "Restaurar" },
    restoreTitle: { en: "Restore This Item?", pt: "Restaurar Este Item?" },
    restoreDescription: {
      en: "The item leaves the trash and comes back to its vault.",
      pt: "O item sai do lixo e volta ao seu cofre.",
    },
    restored: { en: "Restored.", pt: "Restaurado." },
    loading: { en: "Loading the item…", pt: "A carregar o item…" },
    passkey: { en: "Passkey for {name}", pt: "Chave de acesso para {name}" },
  },
  field: {
    name: { en: "Name", pt: "Nome" },
    username: { en: "Username", pt: "Nome de Utilizador" },
    email: { en: "Email", pt: "Email" },
    password: { en: "Password", pt: "Palavra-passe" },
    url: { en: "Web Address", pt: "Endereço Web" },
    urlNumbered: { en: "Web Address {number}", pt: "Endereço Web {number}" },
    oneTimePassword: { en: "One-Time Password", pt: "Palavra-passe Única" },
    note: { en: "Note", pt: "Nota" },
    favorite: { en: "Favorite", pt: "Favorito" },
    holder: { en: "Cardholder Name", pt: "Nome do Titular" },
    number: { en: "Card Number", pt: "Número do Cartão" },
    expiry: { en: "Expiry", pt: "Validade" },
    expiryMonth: { en: "Expiry Month", pt: "Mês de Validade" },
    expiryYear: { en: "Expiry Year", pt: "Ano de Validade" },
    securityCode: { en: "Security Code", pt: "Código de Segurança" },
    pin: { en: "PIN", pt: "PIN" },
    brand: { en: "Brand", pt: "Marca" },
    title: { en: "Title", pt: "Título" },
    firstName: { en: "First Name", pt: "Nome Próprio" },
    middleName: { en: "Middle Name", pt: "Nome do Meio" },
    lastName: { en: "Last Name", pt: "Apelido" },
    telephone: { en: "Telephone", pt: "Telefone" },
    company: { en: "Company", pt: "Empresa" },
    addressLine1: { en: "Address Line 1", pt: "Morada, Linha 1" },
    addressLine2: { en: "Address Line 2", pt: "Morada, Linha 2" },
    city: { en: "City", pt: "Cidade" },
    region: { en: "Region", pt: "Região" },
    postalCode: { en: "Postal Code", pt: "Código Postal" },
    country: { en: "Country", pt: "País" },
    taxNumber: { en: "Tax Number", pt: "Número de Contribuinte" },
    passportNumber: { en: "Passport Number", pt: "Número do Passaporte" },
    licenseNumber: { en: "Driving License Number", pt: "Número da Carta de Condução" },
  },
  brand: {
    visa: { en: "Visa", pt: "Visa" },
    mastercard: { en: "Mastercard", pt: "Mastercard" },
    "american-express": { en: "American Express", pt: "American Express" },
    discover: { en: "Discover", pt: "Discover" },
    "diners-club": { en: "Diners Club", pt: "Diners Club" },
    jcb: { en: "JCB", pt: "JCB" },
    maestro: { en: "Maestro", pt: "Maestro" },
    "union-pay": { en: "UnionPay", pt: "UnionPay" },
    "ru-pay": { en: "RuPay", pt: "RuPay" },
    mir: { en: "Mir", pt: "Mir" },
    other: { en: "Other", pt: "Outra" },
  },
  form: {
    createTitle: { en: "Add {kind}", pt: "Adicionar {kind}" },
    editTitle: { en: "Edit {name}", pt: "Editar {name}" },
    description: {
      en: "Everything you type here is encrypted on this device before it is saved.",
      pt: "Tudo o que escrever aqui é encriptado neste dispositivo antes de ser guardado.",
    },
    generate: { en: "Generate", pt: "Gerar" },
    addUrl: { en: "Add Web Address", pt: "Adicionar Endereço Web" },
    urlLabel: { en: "Web Address {number}", pt: "Endereço Web {number}" },
    removeUrl: { en: "Remove Web Address {number}", pt: "Remover Endereço Web {number}" },
    oneTimePasswordHint: {
      en: "The otpauth:// address or the secret your authenticator setup shows.",
      pt: "O endereço otpauth:// ou o segredo que a configuração do autenticador mostra.",
    },
    customFields: { en: "Custom Fields", pt: "Campos Personalizados" },
    customFieldsDescription: {
      en: "Anything else to keep with this item: a security question, an account number.",
      pt: "Tudo o resto a guardar com este item: uma pergunta de segurança, um número de conta.",
    },
    addField: { en: "Add Field", pt: "Adicionar Campo" },
    fieldName: { en: "Field Name {number}", pt: "Nome do Campo {number}" },
    fieldValue: { en: "Value {number}", pt: "Valor {number}" },
    fieldHidden: { en: "Hidden", pt: "Oculto" },
    removeField: { en: "Remove Field {number}", pt: "Remover Campo {number}" },
    attachmentsDescription: {
      en: "Small files to keep inside this item, up to {size} in all.",
      pt: "Pequenos ficheiros a guardar dentro deste item, até {size} no total.",
    },
    attachmentAdd: { en: "Add Files", pt: "Adicionar Ficheiros" },
    attachmentRemove: { en: "Remove {name}", pt: "Remover {name}" },
    attachmentTooLarge: {
      en: "Attachments can hold up to {size} in all. Remove one or choose a smaller file.",
      pt: "Os anexos podem ter até {size} no total. Remova um ou escolha um ficheiro mais pequeno.",
    },
    nameRequired: { en: "Give the item a name.", pt: "Dê um nome ao item." },
    urlInvalid: { en: "Enter a web address, like example.com.", pt: "Escreva um endereço web, como example.com." },
    oneTimePasswordInvalid: {
      en: "This isn't a one-time password setup this app can read.",
      pt: "Isto não é uma configuração de palavra-passe única que esta aplicação consiga ler.",
    },
    expiryYearInvalid: { en: "Enter four digits, like 2030.", pt: "Escreva quatro dígitos, como 2030." },
    fieldNameRequired: { en: "Give the field a name.", pt: "Dê um nome ao campo." },
    tooLarge: {
      en: "This item is too large to save. Remove an attachment or shorten the note.",
      pt: "Este item é demasiado grande para guardar. Remova um anexo ou encurte a nota.",
    },
    fixErrors: { en: "Fix the fields marked above.", pt: "Corrija os campos assinalados acima." },
    created: { en: "Item added.", pt: "Item adicionado." },
    monthNone: { en: "Not Set", pt: "Não Indicado" },
    brandNone: { en: "Not Set", pt: "Não Indicada" },
  },
  breach: {
    check: { en: "Check for Leaks", pt: "Procurar em Fugas" },
    checking: { en: "Checking…", pt: "A procurar…" },
    found: { en: "Found in {count} leaks: change it.", pt: "Encontrada em {count} fugas: altere-a." },
    foundOne: { en: "Found in 1 leak: change it.", pt: "Encontrada em 1 fuga: altere-a." },
    notFound: { en: "Not found in known leaks.", pt: "Não encontrada em fugas conhecidas." },
    failed: {
      en: "Couldn't check. Try again in a moment.",
      pt: "Não foi possível procurar. Tente de novo daqui a pouco.",
    },
    explain: {
      en: "Only the first 5 characters of the password's SHA-1 hash go to Have I Been Pwned. The password never leaves this device.",
      pt: "Só os primeiros 5 caracteres do hash SHA-1 da palavra-passe vão para o Have I Been Pwned. A palavra-passe nunca sai deste dispositivo.",
    },
  },
  oneTimePassword: {
    remaining: { en: "{seconds} s left", pt: "Faltam {seconds} s" },
    code: { en: "Code", pt: "Código" },
    unreadable: {
      en: "This one-time password can't be read. Edit the item to set it again.",
      pt: "Esta palavra-passe única não pode ser lida. Edite o item para a definir de novo.",
    },
  },
  generator: {
    title: { en: "Password Generator", pt: "Gerador de Palavras-passe" },
    description: {
      en: "Random passwords made on this device. Nothing you generate is sent anywhere.",
      pt: "Palavras-passe aleatórias feitas neste dispositivo. Nada do que gerar é enviado para lado nenhum.",
    },
    mode: { en: "Kind of Password", pt: "Tipo de Palavra-passe" },
    password: { en: "Password", pt: "Palavra-passe" },
    passphrase: { en: "Passphrase", pt: "Frase-passe" },
    result: { en: "Generated Password", pt: "Palavra-passe Gerada" },
    length: { en: "Length", pt: "Comprimento" },
    lowercase: { en: "Lowercase (a–z)", pt: "Minúsculas (a–z)" },
    uppercase: { en: "Uppercase (A–Z)", pt: "Maiúsculas (A–Z)" },
    digits: { en: "Digits (0–9)", pt: "Dígitos (0–9)" },
    symbols: { en: "Symbols (!#$%…)", pt: "Símbolos (!#$%…)" },
    excludeLookAlikes: { en: "Avoid Look-Alikes (0O1lI)", pt: "Evitar Parecidos (0O1lI)" },
    words: { en: "Words", pt: "Palavras" },
    separator: { en: "Separator", pt: "Separador" },
    capitalize: { en: "Capitalize Words", pt: "Maiúsculas Iniciais" },
    digit: { en: "Add a Digit", pt: "Juntar um Dígito" },
    regenerate: { en: "Regenerate", pt: "Gerar Outra" },
    use: { en: "Use This Password", pt: "Usar Esta Palavra-passe" },
    entropy: { en: "{bits} bits of entropy", pt: "{bits} bits de entropia" },
    lastSet: {
      en: "Keep at least one kind of character.",
      pt: "Mantenha pelo menos um tipo de carácter.",
    },
  },
  strength: {
    "very-weak": { en: "Very Weak", pt: "Muito Fraca" },
    weak: { en: "Weak", pt: "Fraca" },
    fair: { en: "Fair", pt: "Razoável" },
    strong: { en: "Strong", pt: "Forte" },
    "very-strong": { en: "Very Strong", pt: "Muito Forte" },
  },
  import: {
    title: { en: "Import", pt: "Importar" },
    description: {
      en: "Bring your passwords from another password manager. The file is read on this device and encrypted before anything is sent.",
      pt: "Traga as suas palavras-passe de outro gestor. O ficheiro é lido neste dispositivo e encriptado antes de qualquer envio.",
    },
    source: { en: "From", pt: "De" },
    google: { en: "Google Passwords (CSV)", pt: "Palavras-passe Google (CSV)" },
    "proton-pass": { en: "Proton Pass (ZIP, JSON or CSV)", pt: "Proton Pass (ZIP, JSON ou CSV)" },
    bitwarden: { en: "Bitwarden (JSON)", pt: "Bitwarden (JSON)" },
    file: { en: "Export File", pt: "Ficheiro Exportado" },
    fileHint: {
      en: "Export it without a password: an encrypted export can't be read here.",
      pt: "Exporte-o sem palavra-passe: uma exportação encriptada não pode ser lida aqui.",
    },
    reading: { en: "Reading the file…", pt: "A ler o ficheiro…" },
    preview: { en: "What Will Be Imported", pt: "O Que Será Importado" },
    previewDescription: {
      en: "Each vault of the file, how many items it has, and where they go.",
      pt: "Cada cofre do ficheiro, quantos itens tem, e para onde vão.",
    },
    vaultItems: { en: "{name}: {count}", pt: "{name}: {count}" },
    destination: { en: "Into", pt: "Para" },
    destinationOf: { en: "Where {name} Goes", pt: "Para Onde Vai {name}" },
    newVault: { en: "A New Vault, “{name}”", pt: "Um Cofre Novo, “{name}”" },
    skipped: { en: "Left Out", pt: "Deixados de Fora" },
    skippedDescription: {
      en: "Entries of the file that won't be imported as they are, and why.",
      pt: "Entradas do ficheiro que não serão importadas como estão, e porquê.",
    },
    skippedEntry: { en: "Entry {position}, {name}: {reason}", pt: "Entrada {position}, {name}: {reason}" },
    skippedNameless: { en: "Entry {position}: {reason}", pt: "Entrada {position}: {reason}" },
    start: { en: "Import {count} Items", pt: "Importar {count} Itens" },
    startOne: { en: "Import 1 Item", pt: "Importar 1 Item" },
    progress: { en: "Importing", pt: "A importar" },
    progressValue: { en: "{done} of {total}", pt: "{done} de {total}" },
    done: { en: "Imported {count} items.", pt: "{count} itens importados." },
    doneOne: { en: "Imported 1 item.", pt: "1 item importado." },
    nothing: { en: "The file has no items to import.", pt: "O ficheiro não tem itens para importar." },
    warning: { en: "Delete the Export File", pt: "Elimine o Ficheiro Exportado" },
    warningDescription: {
      en: "The file you exported is not encrypted: anyone who opens it can read every password. Delete it, and empty the trash, once the import is done.",
      pt: "O ficheiro que exportou não está encriptado: quem o abrir lê todas as palavras-passe. Elimine-o, e esvazie o lixo, quando a importação terminar.",
    },
  },
  importReason: {
    trashed: { en: "it was in the trash", pt: "estava no lixo" },
    empty: { en: "it had nothing in it", pt: "não tinha nada" },
    "malformed-item": { en: "it couldn't be read", pt: "não pôde ser lido" },
    "item-too-large": { en: "it is too large", pt: "é demasiado grande" },
    "attachment-too-large": { en: "its files are too large", pt: "os ficheiros são demasiado grandes" },
    invalid: { en: "it isn't valid", pt: "não é válido" },
    "passkey-unsupported": {
      en: "imported without its passkeys, which this file can't carry",
      pt: "importado sem as chaves de acesso, que este ficheiro não traz",
    },
    other: { en: "it couldn't be imported", pt: "não pôde ser importado" },
  },
  export: {
    title: { en: "Export", pt: "Exportar" },
    description: {
      en: "Take your items to another password manager, or keep a copy. Items in the trash are left out.",
      pt: "Leve os seus itens para outro gestor de palavras-passe, ou guarde uma cópia. Os itens no lixo ficam de fora.",
    },
    bitwarden: { en: "Download Bitwarden JSON", pt: "Transferir JSON do Bitwarden" },
    google: { en: "Download Google CSV", pt: "Transferir CSV do Google" },
    formats: {
      en: "Bitwarden JSON keeps every item and vault, and most password managers import it. Google CSV keeps logins only, for Google Password Manager and Chrome.",
      pt: "O JSON do Bitwarden guarda todos os itens e cofres, e a maioria dos gestores importa-o. O CSV do Google guarda só os inícios de sessão, para o Gestor de Palavras-passe Google e o Chrome.",
    },
    confirmTitle: { en: "Download an Unencrypted File?", pt: "Transferir um Ficheiro Não Encriptado?" },
    confirmDescription: {
      en: "The file is NOT encrypted: anyone who opens it can read every password in it. Keep it somewhere safe, and delete it once you're done.",
      pt: "O ficheiro NÃO está encriptado: quem o abrir lê todas as palavras-passe. Guarde-o num lugar seguro, e elimine-o quando terminar.",
    },
    reason: {
      en: "Other password managers can only read a plain file.",
      pt: "Os outros gestores de palavras-passe só leem um ficheiro simples.",
    },
    confirm: { en: "Download", pt: "Transferir" },
    preparing: { en: "Preparing…", pt: "A preparar…" },
    done: { en: "Downloaded {count} items.", pt: "{count} itens transferidos." },
    doneOne: { en: "Downloaded 1 item.", pt: "1 item transferido." },
    refused: {
      en: "{count} items couldn't be read and were left out.",
      pt: "{count} itens não puderam ser lidos e ficaram de fora.",
    },
    refusedOne: {
      en: "1 item couldn't be read and was left out.",
      pt: "1 item não pôde ser lido e ficou de fora.",
    },
  },
  share: {
    title: { en: "Share {vault}", pt: "Partilhar {vault}" },
    add: { en: "Add a Member", pt: "Adicionar um Membro" },
    addDescription: {
      en: "Give someone, or an agent's Access, their own key to this vault.",
      pt: "Dê a alguém, ou ao Acesso de um agente, a sua própria chave deste cofre.",
    },
    identifier: { en: "Identifier", pt: "Identificador" },
    identifierHint: {
      en: "Their account's identifier, as their Account Settings show it.",
      pt: "O identificador da conta da pessoa, como as Definições da Conta o mostram.",
    },
    identifierRequired: { en: "Enter their identifier.", pt: "Escreva o identificador." },
    noAccount: { en: "No account with that Identifier.", pt: "Não há nenhuma conta com esse Identificador." },
    finding: { en: "Finding…", pt: "A procurar…" },
    confirm: { en: "Add {name}", pt: "Adicionar {name}" },
    compareBefore: {
      en: "Compare this fingerprint with the one {name}'s Account Settings show, by phone or in person, before you add them.",
      pt: "Compare esta impressão digital com a que as Definições da Conta de {name} mostram, por telefone ou em pessoa, antes de a adicionar.",
    },
    agent: { en: "An Agent's Access", pt: "O Acesso de um Agente" },
    readEverything: {
      en: "They'll be able to read everything in this vault.",
      pt: "Poderão ler tudo o que está neste cofre.",
    },
    write: { en: "Write", pt: "Escrever" },
    delete: { en: "Delete", pt: "Eliminar" },
    share: { en: "Share", pt: "Partilhar" },
    permission: { en: "{permission} for {name}", pt: "{permission} para {name}" },
    adding: { en: "Adding…", pt: "A adicionar…" },
    added: { en: "Invitation sent to {name}.", pt: "Convite enviado a {name}." },
    fingerprint: { en: "Fingerprint", pt: "Impressão Digital" },
    fingerprintOf: { en: "Fingerprint of {name}", pt: "Impressão Digital de {name}" },
    fingerprintCompare: {
      en: "Compare this fingerprint with the one their Account Settings show, by phone or in person. If it differs, remove them.",
      pt: "Compare esta impressão digital com a que as Definições da Conta da pessoa mostram, por telefone ou em pessoa. Se for diferente, remova-a.",
    },
    members: { en: "Members", pt: "Membros" },
    membersDescription: {
      en: "Everyone who holds a key to this vault, and what they may do.",
      pt: "Todos os que têm uma chave deste cofre, e o que podem fazer.",
    },
    membersLoading: { en: "Loading members…", pt: "A carregar membros…" },
    owner: { en: "Owner", pt: "Dono" },
    invited: { en: "Invited", pt: "Convidado" },
    account: { en: "Account", pt: "Conta" },
    access: { en: "Agent", pt: "Agente" },
    changed: { en: "Permissions saved.", pt: "Permissões guardadas." },
    remove: { en: "Remove {name}", pt: "Remover {name}" },
    removeWarning: {
      en: "They lose their key, and the vault gets a new one, so they can't read anything written after. What they already read stays with them.",
      pt: "A pessoa perde a chave, e o cofre recebe uma nova, para não ler nada escrito depois. O que já leu fica com ela.",
    },
    removeConfirm: { en: "Remove", pt: "Remover" },
    removed: { en: "{name} removed. The vault's key was changed.", pt: "{name} removido. A chave do cofre mudou." },
    invitationTitle: { en: "Accept {vault}?", pt: "Aceitar {vault}?" },
    invitationDescription: {
      en: "Someone shared this vault with you. Check the fingerprints with them before you trust what is in it.",
      pt: "Alguém partilhou este cofre consigo. Confirme as impressões digitais com a pessoa antes de confiar no que tem.",
    },
    accept: { en: "Accept", pt: "Aceitar" },
    accepted: { en: "Vault accepted.", pt: "Cofre aceite." },
    noShare: {
      en: "Only members allowed to share can add or change members.",
      pt: "Só os membros que podem partilhar adicionam ou alteram membros.",
    },
  },
  /** A vault someone left (`vault.rotation`), until a member who shares it gives it its new key. */
  rotation: {
    title: { en: "Someone Left This Vault", pt: "Alguém Saiu Deste Cofre" },
    description: {
      en: "Give it a new key so they can't read anything added next.",
      pt: "Dê-lhe uma nova chave para que não leia nada do que for adicionado a seguir.",
    },
    renew: { en: "Renew Key", pt: "Renovar Chave" },
    renewing: { en: "Renewing…", pt: "A renovar…" },
    renewed: { en: "The vault has a new key.", pt: "O cofre tem uma nova chave." },
    waitingTitle: { en: "Waiting for a New Key", pt: "À Espera de uma Nova Chave" },
    waitingDescription: {
      en: "Someone left this vault. You can read it, and you can add to it again once a member who shares it renews its key.",
      pt: "Alguém saiu deste cofre. Pode lê-lo, e poderá voltar a adicionar quando um membro que o partilha renovar a sua chave.",
    },
  },
  /**
   * Items of a vault that failed their check (signed by no member's key, or a ciphertext that doesn't open): never
   * shown, counted on one card, so the rest of the vault opens.
   */
  unverified: {
    titleOne: { en: "1 Item Can't Be Verified", pt: "1 Item Não Pode Ser Verificado" },
    title: { en: "{count} Items Can't Be Verified", pt: "{count} Itens Não Podem Ser Verificados" },
    descriptionOne: {
      en: "It was changed, or signed by someone who isn't a member, so it isn't shown. Everything else in this vault is.",
      pt: "Foi alterado, ou assinado por alguém que não é membro, por isso não é mostrado. Tudo o resto deste cofre é.",
    },
    description: {
      en: "They were changed, or signed by someone who isn't a member, so they aren't shown. Everything else in this vault is.",
      pt: "Foram alterados, ou assinados por alguém que não é membro, por isso não são mostrados. Tudo o resto deste cofre é.",
    },
  },
  lock: {
    title: { en: "Locking", pt: "Bloqueio" },
    description: {
      en: "How long your vaults stay open without use, and how long a copied secret stays on the clipboard.",
      pt: "Quanto tempo os cofres ficam abertos sem uso, e quanto tempo um segredo copiado fica na área de transferência.",
    },
    lockAfter: { en: "Lock After", pt: "Bloquear Após" },
    clipboardClearAfter: { en: "Clear the Clipboard After", pt: "Limpar a Área de Transferência Após" },
    minutes: { en: "{count} Minutes", pt: "{count} Minutos" },
    minute: { en: "1 Minute", pt: "1 Minuto" },
    seconds: { en: "{count} Seconds", pt: "{count} Segundos" },
  },
  error: {
    forbidden: { en: "You aren't allowed to do that in this vault.", pt: "Não pode fazer isso neste cofre." },
    "not-found": { en: "That is no longer there.", pt: "Isso já não existe." },
    conflict: {
      en: "Someone changed this at the same time. Reload and try again.",
      pt: "Alguém alterou isto ao mesmo tempo. Recarregue e tente novamente.",
    },
    rotation: { en: "This vault needs a new key first.", pt: "Este cofre precisa primeiro de uma nova chave." },
    unauthorized: { en: "Sign in again to go on.", pt: "Inicie sessão de novo para continuar." },
    "rate-limited": {
      en: "Too many lookups. Wait a minute, then try again.",
      pt: "Demasiadas pesquisas. Espere um minuto e tente de novo.",
    },
    "attachment-too-large": {
      en: "The attachments are too large to save.",
      pt: "Os anexos são demasiado grandes para guardar.",
    },
    "item-too-large": { en: "This item is too large to save.", pt: "Este item é demasiado grande para guardar." },
    invalid: { en: "Something in it isn't valid.", pt: "Algo nele não é válido." },
    unverified: {
      en: "This item can't be verified: it was changed, or signed by someone who isn't a member.",
      pt: "Este item não pode ser verificado: foi alterado, ou assinado por alguém que não é membro.",
    },
    "unsupported-version": {
      en: "A newer version of the app wrote this. Update the app.",
      pt: "Uma versão mais recente da aplicação escreveu isto. Atualize a aplicação.",
    },
    "encrypted-export": {
      en: "This export is encrypted. Export again without a password.",
      pt: "Esta exportação está encriptada. Exporte de novo sem palavra-passe.",
    },
    malformed: {
      en: "This file can't be read. Check that it is the right export.",
      pt: "Este ficheiro não pode ser lido. Confirme que é a exportação certa.",
    },
    "unsupported-format": {
      en: "This kind of file can't be imported from here.",
      pt: "Este tipo de ficheiro não pode ser importado daqui.",
    },
  },
  /** Why the account system refused a folder API call (403 `forbidden` with its `refusal`). */
  refusal: {
    prohibition: {
      en: "Your account can't make changes right now. You can still read and export your items.",
      pt: "A sua conta não pode fazer alterações de momento. Continua a poder ler e exportar os seus itens.",
    },
    authorization: {
      en: "This Access isn't allowed to do that.",
      pt: "Este Acesso não tem permissão para fazer isso.",
    },
    authentication: {
      en: "Confirm it's you: sign in again, then try again.",
      pt: "Confirme que é você: inicie sessão de novo e tente outra vez.",
    },
    closed: {
      en: "Sharadox Credentials isn't open to your account yet.",
      pt: "O Sharadox Credentials ainda não está aberto à sua conta.",
    },
  },
} as const;

/**
 * A phrase in the reader's language, with each `{name}` replaced by its value.
 *
 * @example
 * say(CREDENTIAL_WORDS.common.copied, "pt", { seconds: 30 }); // "Copiado. Limpa-se em 30 s."
 */
export function say(words: Words, locale: CredentialLocale, values: Record<string, string | number> = {}): string {
  return words[locale].replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match));
}

/**
 * What went wrong, in plain words: why the account system refused (the folder API's 403 with its `refusal`:
 * `prohibition`, `authorization`, `authentication`, `closed`), else any error with a `reason` the words know (the
 * folder API's, an item's, an importer's), else a general "please try again". The error's own message is never shown:
 * it may hold details.
 *
 * @example
 * notify(explainCredentialError(error, locale), "error");
 */
export function explainCredentialError(error: unknown, locale: CredentialLocale): string {
  const field = (name: string) =>
    typeof error === "object" && error !== null && name in error ? (error as Record<string, unknown>)[name] : null;
  const known = (words: Record<string, Words>, key: unknown) =>
    typeof key === "string" && Object.hasOwn(words, key) ? words[key] : undefined;
  const words =
    known(CREDENTIAL_WORDS.refusal, field("refusal")) ??
    known(CREDENTIAL_WORDS.error, field("reason")) ??
    CREDENTIAL_WORDS.common.failed;
  return say(words, locale);
}

/**
 * The words of an importer's skip reason ("it was in the trash"), any unknown one as "it couldn't be imported".
 *
 * @example
 * explainImportSkip("trashed", "en"); // "it was in the trash"
 */
export function explainImportSkip(reason: string, locale: CredentialLocale): string {
  const words: Record<string, Words> = CREDENTIAL_WORDS.importReason;
  return say(Object.hasOwn(words, reason) ? words[reason]! : words.other!, locale);
}

/**
 * The item count in words ("1 item", "3 items").
 *
 * @example
 * itemCountText(3, "pt"); // "3 itens"
 */
export function itemCountText(count: number, locale: CredentialLocale): string {
  return count === 1
    ? say(CREDENTIAL_WORDS.vault.countOne, locale)
    : say(CREDENTIAL_WORDS.vault.count, locale, { count });
}

/** The number and date formats of each language. */
const FORMAT_LOCALE: Record<CredentialLocale, string> = { en: "en-US", pt: "pt-PT" };

/**
 * A size in bytes in the reader's language ("512 KB", "1,5 MB").
 *
 * @example
 * sizeText(524288, "en"); // "512 KB"
 */
export function sizeText(bytes: number, locale: CredentialLocale): string {
  const format = (value: number, unit: string) =>
    `${new Intl.NumberFormat(FORMAT_LOCALE[locale], { maximumFractionDigits: 1 }).format(value)} ${unit}`;
  if (bytes < 1024) return format(bytes, "B");
  if (bytes < 1024 * 1024) return format(bytes / 1024, "KB");
  return format(bytes / (1024 * 1024), "MB");
}

/**
 * A date in the reader's language, the date alone, in UTC ("Jan 4, 2027", "04/01/2027").
 *
 * @example
 * dateText("2027-01-04T10:00:00.000Z", "en"); // "Jan 4, 2027"
 */
export function dateText(iso: string, locale: CredentialLocale): string {
  return new Intl.DateTimeFormat(FORMAT_LOCALE[locale], { dateStyle: "medium", timeZone: "UTC" }).format(new Date(iso));
}
