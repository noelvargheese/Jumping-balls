import { Scene } from './components/Scene';
import { Level } from './components/Level';
import { Player } from './components/Player';

function App() {
  return (
    <div style={{ width: '100vw', height: '100vh', background: '#2a2a2a' }}>
      <Scene>
        <Level />
        <Player />
      </Scene>

      {/* UI Overlay */}
      <div style={{
        position: 'absolute',
        top: 20,
        left: 20,
        color: '#00ffff',
        fontFamily: 'monospace',
        pointerEvents: 'none',
        textShadow: '0 0 10px #00ffff'
      }}>
        <h1>THE IRON CATHEDRAL</h1>
        <p>SYSTEM: ONLINE</p>
        <p>CONTROLS: WASD + SPACE</p>
      </div>
    </div>
  );
}

export default App;
