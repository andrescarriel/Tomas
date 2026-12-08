/* __TITLE__ — __QUESTION__
   Modelo: (describe aquí la simplificación). Ver docs/scientific-sources.md */
WE.register('__ID__', {
  mount(api) {
    const L = api.level, A = api.art;           // 0 Explorador · 1 Inventor · 2 Científico
    const st = { x: 500, y: 300, tries: 0 };

    const go = api.button('▶', '¡Probar!', () => { st.tries++; api.sfx('go'); });
    api.controls.append(go);

    const scene = api.scene({
      label: 'Describe la escena para lectores de pantalla',
      down(x, y) { st.x = x; st.y = y; api.sfx('tap'); },
      draw(ctx, t, dt) {
        ctx.fillStyle = '#8fd3ff'; ctx.fillRect(0, 0, 1000, 600);
        A.hills(ctx, 1000, 470, '#b9e4a0');
        ctx.fillStyle = '#8a6a48'; ctx.fillRect(0, 470, 1000, 130);
        A.truck(ctx, st.x, Math.min(st.y, 470), 1, '#e63946', t * 2, 0);
      }
    });

    api.say('__QUESTION__');
    // api.ask('¿Qué crees que pasará?', [{ icon: '👍', label: 'Sí', value: true }, { icon: '👎', label: 'No', value: false }]).then(v => {});
    // api.discover('id', '⭐', 'Título corto', 'Una o dos frases que explican lo que acaba de ver.');
    return { destroy() { scene.destroy(); } };
  }
});
