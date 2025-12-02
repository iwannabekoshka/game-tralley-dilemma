import { useState, useEffect } from 'react';
import DilemmaCard from './components/DilemmaCard';
import Navigation from './components/Navigation';
import { Dilemma } from './types';

function App() {
  const [dilemmas, setDilemmas] = useState<Dilemma[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDilemmas();
  }, []);

  const fetchDilemmas = async () => {
    try {
      // Используем относительный путь - работает и в dev, и в production
      const apiBase = import.meta.env.DEV ? 'http://localhost:5003' : '';
      const response = await fetch(`${apiBase}/api/dilemmas`);
      const data = await response.json();
      setDilemmas(data);
      
      // Загружаем сохраненный индекс из localStorage
      const savedIndex = localStorage.getItem('currentDilemmaIndex');
      if (savedIndex) {
        const index = parseInt(savedIndex);
        if (index >= 0 && index < data.length) {
          setCurrentIndex(index);
        }
      }
    } catch (error) {
      console.error('Ошибка при загрузке дилемм:', error);
    } finally {
      setLoading(false);
    }
  };

  // Функция для обновления конкретной дилеммы из БД
  const refreshDilemma = async (dilemmaId: number) => {
    try {
      const apiBase = import.meta.env.DEV ? 'http://localhost:5003' : '';
      const response = await fetch(`${apiBase}/api/dilemmas/${dilemmaId}`);
      if (response.ok) {
        const updatedDilemma = await response.json();
        setDilemmas(prev => prev.map(d => d.id === dilemmaId ? updatedDilemma : d));
      }
    } catch (error) {
      console.error('Ошибка при обновлении дилеммы:', error);
    }
  };

  const handleNext = () => {
    const nextIndex = (currentIndex + 1) % dilemmas.length;
    setCurrentIndex(nextIndex);
    localStorage.setItem('currentDilemmaIndex', nextIndex.toString());
  };

  const handlePrevious = () => {
    const prevIndex = (currentIndex - 1 + dilemmas.length) % dilemmas.length;
    setCurrentIndex(prevIndex);
    localStorage.setItem('currentDilemmaIndex', prevIndex.toString());
  };

  const handleRandom = () => {
    const randomIndex = Math.floor(Math.random() * dilemmas.length);
    setCurrentIndex(randomIndex);
    localStorage.setItem('currentDilemmaIndex', randomIndex.toString());
  };

  const handleVote = async (dilemmaId: number, option: 'A' | 'B') => {
    // Сохраняем голос в localStorage (для отслеживания, что пользователь уже голосовал)
    const votesKey = `dilemma_${dilemmaId}_vote`;
    localStorage.setItem(votesKey, option);

    // Отправляем на сервер и получаем обновленные данные из БД
    try {
      const apiBase = import.meta.env.DEV ? 'http://localhost:5003' : '';
      const response = await fetch(`${apiBase}/api/dilemmas/${dilemmaId}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ option })
      });

      if (response.ok) {
        const result = await response.json();
        
        // Обновляем локальное состояние на основе данных из БД
        if (result.votes) {
          setDilemmas(prev => prev.map(d => {
            if (d.id === dilemmaId) {
              return {
                ...d,
                optionA: { ...d.optionA, votes: result.votes.optionA },
                optionB: { ...d.optionB, votes: result.votes.optionB }
              };
            }
            return d;
          }));
        } else {
          // Если votes не пришли в ответе, обновляем из БД
          await refreshDilemma(dilemmaId);
        }
      } else {
        console.error('Ошибка при сохранении голоса на сервере');
        // В случае ошибки все равно обновляем локально для лучшего UX
        setDilemmas(prev => prev.map(d => {
          if (d.id === dilemmaId) {
            return {
              ...d,
              optionA: { ...d.optionA, votes: option === 'A' ? d.optionA.votes + 1 : d.optionA.votes },
              optionB: { ...d.optionB, votes: option === 'B' ? d.optionB.votes + 1 : d.optionB.votes }
            };
          }
          return d;
        }));
      }
    } catch (error) {
      console.error('Ошибка при отправке голоса:', error);
      // В случае ошибки все равно обновляем локально
      setDilemmas(prev => prev.map(d => {
        if (d.id === dilemmaId) {
          return {
            ...d,
            optionA: { ...d.optionA, votes: option === 'A' ? d.optionA.votes + 1 : d.optionA.votes },
            optionB: { ...d.optionB, votes: option === 'B' ? d.optionB.votes + 1 : d.optionB.votes }
          };
        }
        return d;
      }));
    }
  };

  if (loading) {
    return (
      <div className="app">
        <div className="loading">Загрузка дилемм...</div>
      </div>
    );
  }

  if (dilemmas.length === 0) {
    return (
      <div className="app">
        <div className="error">Дилеммы не найдены</div>
      </div>
    );
  }

  const currentDilemma = dilemmas[currentIndex];
  const progress = ((currentIndex + 1) / dilemmas.length) * 100;

  return (
    <div className="app">
      <header className="header">
        <h1>Абсурдная дилемма с трамваем</h1>
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${progress}%` }}></div>
        </div>
        <div className="progress-text">
          {currentIndex + 1} / {dilemmas.length}
        </div>
      </header>

      <main className="main">
        <DilemmaCard 
          dilemma={currentDilemma} 
          onVote={handleVote}
        />
      </main>

      <Navigation
        onNext={handleNext}
        onPrevious={handlePrevious}
        onRandom={handleRandom}
        hasNext={currentIndex < dilemmas.length - 1}
        hasPrevious={currentIndex > 0}
      />
    </div>
  );
}

export default App;

