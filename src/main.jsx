
import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

function App() {
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/me')
      .then(response => response.json())
      .then(data => {
        setUser(data.user);
        setIsAdmin(data.isAdmin);
      })
      .catch(error => {
        console.error('Error cargando cuenta:', error);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <header className="navbar">
        <h2>CUXIAL <span>STORE</span></h2>

        <nav>
          <a href="#inicio">Inicio</a>
          <a href="#tienda">Tienda</a>
          <a href="https://discord.gg/HuxSKXPc4">Discord</a>

          {loading ? (
            <span> Cargando...</span>
          ) : user ? (
            <div className="login">
              <img
                src={
                  user.avatar
                    ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png`
                    : `https://cdn.discordapp.com/embed/avatars/0.png`
                }
                alt="Avatar"
                width="32"
                style={{ borderRadius: '50%', verticalAlign: 'middle' }}
              />
              <span>{user.global_name || user.username}</span>
              {isAdmin && <span> 👑 ADMIN</span>}
            </div>
          ) : (
            <a className="login" href="/auth/discord">
              Iniciar sesión
            </a>
          )}
        </nav>
      </header>

      <main>
        <section className="hero" id="inicio">
          <p className="tag">LA TIENDA DEFINITIVA DE MTA:SA</p>
          <h1>
            ELEVA TU SERVIDOR<br />
            <span>AL SIGUIENTE NIVEL.</span>
          </h1>
          <p className="description">
            Scripts exclusivos para transformar tu servidor MTA:SA.
            Calidad, rendimiento y estilo en un solo lugar.
          </p>
          <a className="buy" href="#tienda">EXPLORAR TIENDA</a>
        </section>

        <section className="store" id="tienda">
          <p className="tag">CATÁLOGO EXCLUSIVO</p>
          <h2>NUESTROS <span>SCRIPTS</span></h2>

          <div className="products">
            <article className="product">
              <div className="product-icon">⚙️</div>
              <h3>Scripts de sistemas</h3>
              <p>Sistemas personalizados para tu servidor.</p>
              <span className="price">Consultar precio</span>
              <a href="https://discord.gg/HuxSKXPc4">CONSULTAR</a>
            </article>

            <article className="product">
              <div className="product-icon">🚘</div>
              <h3>Scripts de vehículos</h3>
              <p>Funciones y herramientas para vehículos.</p>
              <span className="price">Consultar precio</span>
              <a href="https://discord.gg/HuxSKXPc4">CONSULTAR</a>
            </article>

            <article className="product">
              <div className="product-icon">🛡️</div>
              <h3>Scripts de administración</h3>
              <p>Herramientas para gestionar tu comunidad.</p>
              <span className="price">Consultar precio</span>
              <a href="https://discord.gg/HuxSKXPc4">CONSULTAR</a>
            </article>
          </div>
        </section>
      </main>

      <footer>
        © 2026 CUXIAL STORE · Todos los derechos reservados.
      </footer>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
