import { useState, useEffect } from 'react';
import { Dilemma } from '../types';
import './DilemmaCard.css';

interface DilemmaCardProps {
  dilemma: Dilemma;
  onVote: (dilemmaId: number, option: 'A' | 'B') => void;
}

const DilemmaCard = ({ dilemma, onVote }: DilemmaCardProps) => {
  const [hasVoted, setHasVoted] = useState(false);
  const [userVote, setUserVote] = useState<'A' | 'B' | null>(null);
  const [localVotes, setLocalVotes] = useState({
    optionA: dilemma?.optionA?.votes ?? 0,
    optionB: dilemma?.optionB?.votes ?? 0
  });

  useEffect(() => {
    if (!dilemma || !dilemma.optionA || !dilemma.optionB) {
      return;
    }

    // Проверяем, голосовал ли пользователь ранее (только для отслеживания факта голосования)
    const votesKey = `dilemma_${dilemma.id}_vote`;
    const savedVote = localStorage.getItem(votesKey);
    
    if (savedVote) {
      setHasVoted(true);
      setUserVote(savedVote as 'A' | 'B');
    } else {
      setHasVoted(false);
      setUserVote(null);
    }

    // Используем актуальные данные из БД (приходят через props)
    setLocalVotes({
      optionA: dilemma.optionA?.votes ?? 0,
      optionB: dilemma.optionB?.votes ?? 0
    });
  }, [dilemma]);

  const handleVote = (option: 'A' | 'B') => {
    if (hasVoted) return;

    const newVotes = {
      optionA: option === 'A' ? localVotes.optionA + 1 : localVotes.optionA,
      optionB: option === 'B' ? localVotes.optionB + 1 : localVotes.optionB
    };

    setLocalVotes(newVotes);
    setHasVoted(true);
    setUserVote(option);

    // Сохраняем факт голосования в localStorage (для отслеживания, что пользователь уже голосовал)
    const votesKey = `dilemma_${dilemma.id}_vote`;
    localStorage.setItem(votesKey, option);

    // Временно обновляем локальное состояние для мгновенной обратной связи
    setLocalVotes(newVotes);

    // Отправляем на сервер (данные из БД придут через обновление props)
    onVote(dilemma.id, option);
  };

  // Защита от отсутствующих данных
  if (!dilemma || !dilemma.optionA || !dilemma.optionB) {
    return <div className="dilemma-card">Загрузка...</div>;
  }

  const totalVotes = localVotes.optionA + localVotes.optionB;
  const percentageA = totalVotes > 0 ? (localVotes.optionA / totalVotes) * 100 : 0;
  const percentageB = totalVotes > 0 ? (localVotes.optionB / totalVotes) * 100 : 0;

  // Убеждаемся, что мы используем строки, а не объекты
  const optionAText = typeof dilemma.optionA === 'string' ? dilemma.optionA : dilemma.optionA.text;
  const optionBText = typeof dilemma.optionB === 'string' ? dilemma.optionB : dilemma.optionB.text;

  return (
    <div className="dilemma-card">
      <h2 className="dilemma-title">{dilemma.title || 'Дилемма'}</h2>
      <p className="dilemma-question">{dilemma.question || ''}</p>

      <div className="options-container">
        <button
          className={`option-button option-a ${hasVoted && userVote === 'A' ? 'selected' : ''} ${hasVoted ? 'disabled' : ''}`}
          onClick={() => handleVote('A')}
          disabled={hasVoted}
        >
          <div className="option-content">
            <span className="option-label">Вариант A</span>
            <span className="option-text">{optionAText}</span>
          </div>
          {hasVoted && (
            <div className="option-stats">
              <div className="vote-percentage">{percentageA.toFixed(1)}%</div>
              <div className="vote-count">{localVotes.optionA} голосов</div>
            </div>
          )}
        </button>

        <div className="vs-divider">VS</div>

        <button
          className={`option-button option-b ${hasVoted && userVote === 'B' ? 'selected' : ''} ${hasVoted ? 'disabled' : ''}`}
          onClick={() => handleVote('B')}
          disabled={hasVoted}
        >
          <div className="option-content">
            <span className="option-label">Вариант B</span>
            <span className="option-text">{optionBText}</span>
          </div>
          {hasVoted && (
            <div className="option-stats">
              <div className="vote-percentage">{percentageB.toFixed(1)}%</div>
              <div className="vote-count">{localVotes.optionB} голосов</div>
            </div>
          )}
        </button>
      </div>

      {hasVoted && (
        <div className="results-container">
          <div className="results-bar">
            <div 
              className="results-bar-a" 
              style={{ width: `${percentageA}%` }}
            >
              <span className="results-text">{percentageA.toFixed(1)}%</span>
            </div>
            <div 
              className="results-bar-b" 
              style={{ width: `${percentageB}%` }}
            >
              <span className="results-text">{percentageB.toFixed(1)}%</span>
            </div>
          </div>
          <div className="total-votes">Всего проголосовало: {totalVotes}</div>
        </div>
      )}
    </div>
  );
};

export default DilemmaCard;

