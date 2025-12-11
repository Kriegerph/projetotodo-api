// Importações
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const Database = require('better-sqlite3'); // Driver SQLite

// -----------------------------------------------------
// 1. CONFIGURAÇÃO DO BANCO DE DADOS SQLITE
// -----------------------------------------------------

// O banco de dados será um arquivo chamado 'tarefas.db'
const DB_PATH = 'tarefas.db';
const db = new Database(DB_PATH, { verbose: console.log }); // O {verbose} imprime as queries no console

// -----------------------------------------------------
// 2. INICIALIZAÇÃO DA TABELA (Se ela não existir)
// -----------------------------------------------------

// Crie uma função para garantir que a tabela TAREFAS exista
db.exec(`
    CREATE TABLE IF NOT EXISTS TAREFAS (
        ID INTEGER PRIMARY KEY AUTOINCREMENT,
        TITULO TEXT NOT NULL,
        DESCRICAO TEXT,
        DATA TEXT,
        PRIORIDADE TEXT,
        CONCLUIDA INTEGER DEFAULT 0,
        CATEGORIA TEXT
    );
`);

console.log('Banco de dados SQLite conectado e tabela TAREFAS verificada.');

// -----------------------------------------------------
// 3. CONFIGURAÇÃO DO SERVIDOR EXPRESS
// -----------------------------------------------------

const app = express();
const PORT = 3000;

app.use(cors());
app.use(bodyParser.json());

// -----------------------------------------------------
// 4. ROTAS DA API (ENDPOINT DE BUSCA)
// -----------------------------------------------------

app.get('/', (req, res) => {
  res.send('Servidor da API de Tarefas rodando! Acesse /tarefas para ver os dados brutos.');
});

/**
 * Rota GET /tarefas
 * Busca todas as tarefas no banco de dados SQLite.
 */
app.get('/tarefas', (req, res) => {
  try {
    const sql = 'SELECT ID, TITULO, DESCRICAO, DATA, PRIORIDADE, CONCLUIDA, CATEGORIA FROM TAREFAS';
    // Método all() do better-sqlite3 para buscar múltiplas linhas
    const tarefas = db.prepare(sql).all();

    // SQLite usa 1/0 para boolean, converta para true/false se necessário no frontend
    // Mas por enquanto, vamos retornar como está.
    res.json(tarefas);
  } catch (err) {
    console.error('Erro ao buscar tarefas no SQLite:', err);
    res.status(500).json({ error: 'Erro ao buscar tarefas.', details: err.message });
  }
});

/**
 * Rota POST /tarefas
 * Insere uma nova tarefa no banco de dados SQLite.
 */
app.post('/tarefas', (req, res) => {
  // 1. Recebe os dados do corpo da requisição enviada pelo Angular
  const { titulo, descricao, data, prioridade, categoria, concluida } = req.body;

  // 2. Query SQL de INSERT
  const sql = `
        INSERT INTO TAREFAS (TITULO, DESCRICAO, DATA, PRIORIDADE, CATEGORIA, CONCLUIDA)
        VALUES (?, ?, ?, ?, ?, ?)
    `;

  // 3. Array de parâmetros para evitar SQL Injection
  // Nota: O SQLite armazena booleanos como 0 (false) ou 1 (true)
  const params = [
    titulo,
    descricao || null, // Permite NULL se não for enviado
    data || null,
    prioridade,
    categoria || null,
    concluida ? 1 : 0, // Converte boolean para 1 ou 0
  ];

  try {
    // O método run() do better-sqlite3 executa INSERT/UPDATE/DELETE
    const info = db.prepare(sql).run(params);

    // Retorna o novo ID gerado pelo banco para o frontend,
    // junto com o objeto que foi inserido.
    res.status(201).json({
      message: 'Tarefa adicionada com sucesso!',
      id: info.lastInsertRowid, // O ID que o SQLite gerou
      ...req.body, // Retorna o objeto original
    });
  } catch (err) {
    console.error('Erro ao inserir tarefa:', err);
    res.status(500).json({
      error: 'Falha ao adicionar tarefa no banco de dados.',
      details: err.message,
    });
  }
});

// -----------------------------------------------------
// 5. INICIAR O SERVIDOR
// -----------------------------------------------------

app.listen(PORT, () => {
  console.log(`API rodando em http://localhost:${PORT}`);
});
