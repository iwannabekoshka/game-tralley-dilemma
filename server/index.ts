import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { initDatabase, getVoteCounts, saveVote, getAllVoteCounts, getStatistics, closeDatabase } from './database';

const app = express();
const PORT = process.env.PORT || 5003;
const NODE_ENV = process.env.NODE_ENV || 'development';

app.use(cors());
app.use(express.json());

// Логирование в production
if (NODE_ENV === 'production') {
  console.log(`Сервер запущен в production режиме на порту ${PORT}`);
} else {
  console.log(`Сервер запущен в development режиме на порту ${PORT}`);
}

// Инициализируем базу данных при запуске
initDatabase();

// Обработка закрытия приложения
process.on('SIGINT', () => {
  closeDatabase();
  process.exit(0);
});

process.on('SIGTERM', () => {
  closeDatabase();
  process.exit(0);
});

// Читаем данные из tasks.json
const getDilemmas = () => {
  const dataPath = path.join(process.cwd(), 'tasks.json');
  const data = fs.readFileSync(dataPath, 'utf-8');
  return JSON.parse(data);
};

// Получить все дилеммы с актуальными голосами из БД
app.get('/api/dilemmas', (req, res) => {
  try {
    const data = getDilemmas();
    const voteCounts = getAllVoteCounts();
    
    // Объединяем данные дилемм с голосами из БД
    const dilemmasWithVotes = data.absurdTrolleyProblems.map((dilemma: any) => {
      const votes = voteCounts[dilemma.id] || { optionA: 0, optionB: 0 };
      return {
        ...dilemma,
        optionA: {
          ...dilemma.optionA,
          votes: votes.optionA
        },
        optionB: {
          ...dilemma.optionB,
          votes: votes.optionB
        }
      };
    });
    
    res.json(dilemmasWithVotes);
  } catch (error) {
    console.error('Ошибка при загрузке дилемм:', error);
    res.status(500).json({ error: 'Ошибка при загрузке дилемм' });
  }
});

// Получить дилемму по ID с актуальными голосами из БД
app.get('/api/dilemmas/:id', (req, res) => {
  try {
    const data = getDilemmas();
    const id = parseInt(req.params.id);
    const dilemma = data.absurdTrolleyProblems.find((d: any) => d.id === id);
    
    if (!dilemma) {
      return res.status(404).json({ error: 'Дилемма не найдена' });
    }
    
    // Получаем актуальные голоса из БД
    const votes = getVoteCounts(id);
    
    const dilemmaWithVotes = {
      ...dilemma,
      optionA: {
        ...dilemma.optionA,
        votes: votes.optionA
      },
      optionB: {
        ...dilemma.optionB,
        votes: votes.optionB
      }
    };
    
    res.json(dilemmaWithVotes);
  } catch (error) {
    console.error('Ошибка при загрузке дилеммы:', error);
    res.status(500).json({ error: 'Ошибка при загрузке дилеммы' });
  }
});

// Проголосовать - сохраняем в БД
app.post('/api/dilemmas/:id/vote', (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { option } = req.body; // 'A' или 'B'
    
    if (!option || (option !== 'A' && option !== 'B')) {
      return res.status(400).json({ error: 'Неверный вариант голосования' });
    }
    
    // Проверяем, существует ли дилемма
    const data = getDilemmas();
    const dilemma = data.absurdTrolleyProblems.find((d: any) => d.id === id);
    
    if (!dilemma) {
      return res.status(404).json({ error: 'Дилемма не найдена' });
    }
    
    // Сохраняем голос в БД
    const success = saveVote(id, option);
    
    if (!success) {
      return res.status(500).json({ error: 'Ошибка при сохранении голоса' });
    }
    
    // Возвращаем обновленные данные
    const votes = getVoteCounts(id);
    
    res.json({ 
      success: true, 
      message: 'Голос учтен',
      votes: votes
    });
  } catch (error) {
    console.error('Ошибка при голосовании:', error);
    res.status(500).json({ error: 'Ошибка при голосовании' });
  }
});

// Получить статистику
app.get('/api/statistics', (req, res) => {
  try {
    const stats = getStatistics();
    res.json(stats);
  } catch (error) {
    console.error('Ошибка при получении статистики:', error);
    res.status(500).json({ error: 'Ошибка при получении статистики' });
  }
});

// Раздача статических файлов React приложения (только в production)
if (NODE_ENV === 'production') {
  const distPath = path.join(process.cwd(), 'dist');
  
  // Проверяем, существует ли папка dist
  if (fs.existsSync(distPath)) {
    // Раздаем статические файлы из папки dist
    app.use(express.static(distPath));
    
    // Fallback на index.html для SPA роутинга (все не-API запросы)
    app.get('*', (req, res) => {
      // Пропускаем API запросы
      if (req.path.startsWith('/api')) {
        return res.status(404).json({ error: 'API endpoint не найден' });
      }
      
      // Отдаем index.html для всех остальных запросов
      const indexPath = path.join(distPath, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Файл index.html не найден. Убедитесь, что приложение собрано.');
      }
    });
    
    console.log('Статические файлы React приложения раздаются из папки dist');
  } else {
    console.warn('Папка dist не найдена. Запустите "npm run build" для сборки приложения.');
  }
}

app.listen(PORT, () => {
  console.log(`Сервер запущен на http://localhost:${PORT}`);
  if (NODE_ENV === 'production') {
    console.log('React приложение доступно на http://localhost:' + PORT);
  }
});

