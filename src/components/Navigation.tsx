import './Navigation.css';

interface NavigationProps {
  onNext: () => void;
  onPrevious: () => void;
  onRandom: () => void;
  hasNext: boolean;
  hasPrevious: boolean;
}

const Navigation = ({ onNext, onPrevious, onRandom, hasNext, hasPrevious }: NavigationProps) => {
  return (
    <nav className="navigation">
      <button 
        className="nav-button prev-button" 
        onClick={onPrevious}
        disabled={!hasPrevious}
      >
        ← Предыдущая
      </button>
      
      <button 
        className="nav-button random-button" 
        onClick={onRandom}
      >
        🎲 Случайная
      </button>
      
      <button 
        className="nav-button next-button" 
        onClick={onNext}
        disabled={!hasNext}
      >
        Следующая →
      </button>
    </nav>
  );
};

export default Navigation;

