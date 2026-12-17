const missions = [
  [
    ["Blog Simples","nav footer main header"],
    ["Portfólio Pessoal","main header footer section"],
    ["Página de Contato","form main header footer"],
    ["Página Inicial","nav main header footer"],
    ["Sobre Nós","main section header footer"],
    ["Página de Serviços","section header footer nav"],
    ["Mini Landing Page","main header footer button"],
    ["Página de Produto","section footer main header"],
    ["Página Institucional","main footer section header"],
    ["Blog de Notícias","article header footer main"],
    ["Clube de leitura",""],
    ["Receitas de família",""],
    ["Guia do bairro",""],
    ["Estúdio de música","ul a"],
    ["Feira escolar",""]
  ],
  [
    ["Blog com Sidebar","aside article nav article footer header"],
    ["Página de Artigos","article main aside article footer header"],
    ["Portal de Notícias","article section nav aside article footer header"],
    ["Blog com Categorias","article aside section article footer header"],
    ["Notícias Regionais","article nav main aside footer header"],
    ["Blog Temático","section article aside article footer header"],
    ["Blog com Entrevistas","article main aside footer header"],
    ["Site Educacional","nav section footer header"],
    ["Portal de Eventos","section article footer header"],
    ["Notícias com Lateral","article aside article main footer header"],
    ["Revista de cinema",""],
    ["Boletim esportivo",""],
    ["Rádio comunitária",""],
    ["Museu virtual",""],
    ["Agenda cultural",""]
  ],
  [
    ["Site de Notícias","section nav figure time address article footer header"],
    ["Artigo Científico","article figure time address main footer header"],
    ["Página de Evento","time section address footer header"],
    ["Notícia com Foto","article figure time address main footer header"],
    ["Currículo Online","article section address main footer header"],
    ["Catálogo de Produtos","figure nav section main footer header"],
    ["Jornal Digital","article section time nav footer header"],
    ["Blog de Viagem","article figure time address main footer header"],
    ["Página de Empresa","section address main footer header"],
    ["Artigo com Mídia","article figure time address main footer header"],
    ["Concurso de fotografia",""],
    ["Arquivo histórico",""],
    ["Observatório do clima",""],
    ["Festival de teatro",""],
    ["Atlas de espécies",""]
  ],
  [
    ["Portal Complexo","section details mark nav main article footer header"],
    ["FAQ Interativo","details summary section main footer header"],
    ["Blog Técnico","mark details summary article main footer header"],
    ["Artigo Expandido","address time article details summary figure footer header"],
    ["Portal Interativo","aside details summary section footer header"],
    ["Dicionário Web","article mark details summary section footer main"],
    ["Perfil Profissional","address mark details summary main footer header"],
    ["Tutorial Interativo","mark details summary section footer main"],
    ["Currículo Moderno","section mark details summary main footer header"],
    ["Enciclopédia Online","mark details summary article main footer header"],
    ["Manual de instalação",""],
    ["Central de suporte",""],
    ["Glossário médico",""],
    ["Análise de dados",""],
    ["Laboratório de código",""]
  ],
  [
    ["Site Complexo com Microdados","nav article section time address figure details summary mark main footer header"],
    ["Aplicação Web Completa","nav aside time address figure details summary article section mark main footer header"],
    ["Painel de energia",""],
    ["Revisão de contrato",""],
    ["Reserva de voos",""],
    ["Fórum de programação",""],
    ["Leilão de arte",""],
    ["Pesquisa de satisfação",""],
    ["Painel de entregas",""],
    ["Curso de idiomas","abbr dfn"],
    ["Auditoria de preços",""],
    ["Simulador de crédito",""],
    ["Catálogo de mapas",""],
    ["Documentação de API",""],
    ["Relatório de acessibilidade",""]
  ]
];

const prompts = {
  header: 'Bloco de abertura com logotipo e apresentação do site',
  nav: 'Conjunto dos principais links de navegação',
  main: 'Região dominante, única e visível deste documento',
  footer: 'Bloco final com créditos e direitos autorais',
  section: 'Divisão temática com título próprio, parte de um texto maior',
  article: 'Publicação independente que pode ser distribuída em outro site',
  form: 'Contêiner dos campos que serão enviados ao servidor',
  h1: 'Título de maior hierarquia da página',
  ul: 'Lista de tópicos cuja ordem pode mudar sem alterar o sentido',
  ol: 'Lista de passos que precisam ser seguidos em sequência',
  a: 'Texto que leva o leitor a outra página ao ser ativado',
  p: 'Parágrafo de apresentação em texto corrido',
  button: 'Controle clicável para executar uma ação sem mudar de página',
  aside: 'Bloco complementar que pode ser removido sem afetar o texto central',
  label: 'Nome visível associado ao campo de pesquisa pelo atributo for',
  blockquote: 'Trecho extenso de outra fonte, citado em bloco',
  q: 'Citação curta integrada à frase',
  strong: 'Aviso de grande importância para o leitor',
  em: 'Palavra cuja ênfase muda o sentido da frase',
  abbr: 'Sigla com a forma expandida no atributo title',
  time: 'Data de publicação com valor legível por máquina em datetime',
  address: 'Dados para entrar em contato com o autor da publicação',
  figure: 'Ilustração e legenda agrupadas como uma unidade independente',
  figcaption: 'Legenda que identifica a ilustração dentro da figura',
  cite: 'Título da obra usada como referência bibliográfica',
  dl: 'Lista de associações entre termos e descrições',
  dt: 'Termo que inicia um par termo–descrição numa lista de definições',
  dd: 'Descrição associada ao termo anterior numa lista de definições',
  caption: 'Título que identifica a tabela inteira',
  th: 'Célula que nomeia uma coluna da tabela',
  details: 'Componente nativo que expande e recolhe conteúdo adicional',
  summary: 'Rótulo clicável que abre o bloco nativo de detalhes',
  mark: 'Ocorrência realçada por corresponder à busca atual',
  code: 'Fragmento de código-fonte dentro de uma frase',
  kbd: 'Atalho de teclado que o usuário deve pressionar',
  samp: 'Exemplo de saída textual gerada pelo programa',
  pre: 'Bloco que preserva espaços e quebras de linha do original',
  dfn: 'Primeira ocorrência do termo na frase que o define',
  fieldset: 'Grupo de controles relacionados dentro do formulário',
  legend: 'Título nativo do grupo de campos do formulário',
  meter: 'Medição escalar em faixa conhecida, como o nível da bateria',
  progress: 'Fração concluída de uma operação em andamento',
  output: 'Resultado calculado a partir de dois campos do formulário',
  del: 'Trecho removido na revisão do documento',
  ins: 'Texto adicionado na nova revisão do documento',
  s: 'Preço antigo que perdeu a validade, sem indicar edição do documento',
  data: 'Nome de produto ligado a um código interno pelo atributo value',
  var: 'Símbolo de uma variável na expressão matemática',
  bdi: 'Nome de usuário com direção de escrita desconhecida, isolado do texto',
  wbr: 'Ponto opcional para quebra de linha dentro de um identificador longo',
  ruby: 'Conjunto que une caracteres à anotação de pronúncia',
  rt: 'Texto da pronúncia dentro de uma anotação ruby',
  optgroup: 'Grupo nomeado de opções dentro de uma lista de seleção',
  datalist: 'Conjunto de sugestões para um campo que aceita texto livre',
  dialog: 'Janela nativa que pode ser aberta com showModal()'
};


const names = ['Fácil','Médio','Difícil','Expert','Extremo'];
const sizes = [6,8,10,12,16];

const pool = Object.keys(prompts);
const groups = ['header','aside','time','details','meter'].map(key => pool.indexOf(key));
const focus = [
  'ol ul nav article form',
  'cite time blockquote aside ol',
  'figcaption dl th time dt',
  'kbd details dfn pre samp',
  'meter del optgroup code data fieldset progress ruby s output figcaption samp caption'
];

function buildMission(level,index) {
  const [title,original] = missions[level][index];
  const tags = new Set(original.split(' ').filter(Boolean));
  const start = groups[level], end = groups[level+1] ?? pool.length;
  const extraIndex = index - (level === 4 ? 2 : 10);
  if (extraIndex >= 0) tags.add(focus[level].split(' ')[extraIndex]);
  // Alternate new concepts and earlier material in each mission.
  for (let i=0; tags.size<sizes[level]; i++) {
    tags.add(pool[start+(index*3+i)%(end-start)]);
    if (tags.size<sizes[level]) tags.add(pool[(index*5+i)%end]);
  }
  const choices = shuffle(pool.slice(0,end).filter(tag=>!tags.has(tag))).slice(0,3+level);
  return {title, tasks:shuffle([...tags]), choices:shuffle([...tags,...choices])};
}

function shuffle(items) {
  for (let i=items.length-1; i>0; i--) {
    const j = Math.floor(Math.random()*(i+1));
    [items[i],items[j]] = [items[j],items[i]];
  }
  return items;
}

module.exports={names,sizes,prompts,buildMission};
