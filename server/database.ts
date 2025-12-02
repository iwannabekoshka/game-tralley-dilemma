import fs from 'fs';
import path from 'path';

const dbPath = path.join(process.cwd(), 'votes.json');

interface VoteCounts {
  [dilemmaId: number]: {
    optionA: number;
    optionB: number;
  };
}

interface VoteData {
  votes: VoteCounts;
  lastUpdated: string;
}

// Инициализация базы данных
export const initDatabase = () => {
  if (!fs.existsSync(dbPath)) {
    const initialData: VoteData = {
      votes: {},
      lastUpdated: new Date().toISOString()
    };
    fs.writeFileSync(dbPath, JSON.stringify(initialData, null, 2), 'utf-8');
    console.log('База данных инициализирована');
  } else {
    console.log('База данных загружена');
  }
};

// Чтение данных из файла
const readData = (): VoteData => {
  try {
    if (!fs.existsSync(dbPath)) {
      initDatabase();
    }
    const data = fs.readFileSync(dbPath, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Ошибка при чтении данных:', error);
    return { votes: {}, lastUpdated: new Date().toISOString() };
  }
};

// Запись данных в файл
const writeData = (data: VoteData) => {
  try {
    data.lastUpdated = new Date().toISOString();
    fs.writeFileSync(dbPath, JSON.stringify(data, null, 2), 'utf-8');
  } catch (error) {
    console.error('Ошибка при записи данных:', error);
    throw error;
  }
};

// Получить количество голосов для дилеммы
export const getVoteCounts = (dilemmaId: number) => {
  const data = readData();
  const votes = data.votes[dilemmaId];
  
  if (votes) {
    return {
      optionA: votes.optionA,
      optionB: votes.optionB
    };
  }
  
  return {
    optionA: 0,
    optionB: 0
  };
};

// Сохранить голос
export const saveVote = (dilemmaId: number, option: 'A' | 'B'): boolean => {
  try {
    const data = readData();
    
    // Инициализируем запись для дилеммы, если её нет
    if (!data.votes[dilemmaId]) {
      data.votes[dilemmaId] = {
        optionA: 0,
        optionB: 0
      };
    }
    
    // Увеличиваем счетчик голосов
    if (option === 'A') {
      data.votes[dilemmaId].optionA += 1;
    } else {
      data.votes[dilemmaId].optionB += 1;
    }
    
    writeData(data);
    return true;
  } catch (error) {
    console.error('Ошибка при сохранении голоса:', error);
    return false;
  }
};

// Получить все голоса для всех дилемм
export const getAllVoteCounts = (): VoteCounts => {
  const data = readData();
  return data.votes;
};

// Получить статистику по всем дилеммам
export const getStatistics = () => {
  const data = readData();
  const votes = data.votes;
  
  let totalVotes = 0;
  let dilemmasWithVotes = 0;
  
  Object.values(votes).forEach(vote => {
    const sum = vote.optionA + vote.optionB;
    if (sum > 0) {
      dilemmasWithVotes += 1;
      totalVotes += sum;
    }
  });
  
  return {
    totalVotes,
    dilemmasWithVotes
  };
};

// Закрыть соединение с БД (для совместимости с предыдущим API)
export const closeDatabase = () => {
  // JSON файл не требует закрытия соединения
  console.log('База данных закрыта');
};
