/**
 * Sweet Catch Party! - Particle System
 * Manages floating stars, hearts, confetti, text popups, and background clouds.
 */

class ParticleSystem {
  constructor() {
    this.particles = [];
    this.floatingTexts = [];
    this.clouds = [];
    this.initClouds();
  }

  initClouds() {
    this.clouds = [];
    for (let i = 0; i < 6; i++) {
      this.clouds.push({
        x: Math.random() * 800,
        y: 40 + Math.random() * 180,
        radius: 30 + Math.random() * 25,
        speed: 0.2 + Math.random() * 0.3,
        opacity: 0.25 + Math.random() * 0.25
      });
    }
  }

  addBurst(x, y, type = 'star', count = 12, customColor = null) {
    const colors = customColor ? [customColor] : ['#ff7675', '#fd79a8', '#ffeaa7', '#55efc4', '#74b9ff', '#a29bfe'];
    
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const speed = 2 + Math.random() * 5;
      this.particles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.5,
        size: 6 + Math.random() * 8,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: 1,
        life: 1,
        decay: 0.02 + Math.random() * 0.02,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.2,
        type: type
      });
    }
  }

  addTextPopup(x, y, text, color = '#ff7675', fontSize = 24) {
    this.floatingTexts.push({
      x: x,
      y: y,
      vy: -2,
      text: text,
      color: color,
      fontSize: fontSize,
      alpha: 1,
      life: 1,
      decay: 0.025,
      scale: 1.3
    });
  }

  addFeverShower(width, height) {
    for (let i = 0; i < 3; i++) {
      this.particles.push({
        x: Math.random() * width,
        y: -10,
        vx: (Math.random() - 0.5) * 2,
        vy: 3 + Math.random() * 4,
        size: 8 + Math.random() * 10,
        color: ['#fd79a8', '#ffeaa7', '#74b9ff', '#55efc4', '#a29bfe'][Math.floor(Math.random() * 5)],
        alpha: 1,
        life: 1,
        decay: 0.015,
        rotation: Math.random() * Math.PI,
        vRot: 0.1,
        type: Math.random() > 0.5 ? 'star' : 'confetti'
      });
    }
  }

  update(width, height) {
    // Update background clouds
    this.clouds.forEach(cloud => {
      cloud.x += cloud.speed;
      if (cloud.x - cloud.radius > width) {
        cloud.x = -cloud.radius * 2;
        cloud.y = 40 + Math.random() * 180;
      }
    });

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.15; // Gravity
      p.rotation += p.vRot;
      p.alpha -= p.decay;

      if (p.alpha <= 0) {
        this.particles.splice(i, 1);
      }
    }

    // Update floating text popups
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const t = this.floatingTexts[i];
      t.y += t.vy;
      t.vy *= 0.96;
      if (t.scale > 1.0) t.scale -= 0.03;
      t.alpha -= t.decay;

      if (t.alpha <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  drawClouds(ctx) {
    ctx.save();
    this.clouds.forEach(c => {
      ctx.fillStyle = `rgba(255, 255, 255, ${c.opacity})`;
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.radius, 0, Math.PI * 2);
      ctx.arc(c.x + c.radius * 0.6, c.y - c.radius * 0.3, c.radius * 0.7, 0, Math.PI * 2);
      ctx.arc(c.x - c.radius * 0.6, c.y - c.radius * 0.3, c.radius * 0.7, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  draw(ctx) {
    // Draw Particles
    ctx.save();
    this.particles.forEach(p => {
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;
      ctx.strokeStyle = p.color;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);

      if (p.type === 'star') {
        this.drawStar(ctx, 0, 0, 5, p.size, p.size / 2);
      } else if (p.type === 'heart') {
        this.drawHeart(ctx, 0, 0, p.size);
      } else if (p.type === 'confetti') {
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    });
    ctx.restore();

    // Draw Floating Text
    ctx.save();
    this.floatingTexts.forEach(t => {
      ctx.globalAlpha = Math.max(0, t.alpha);
      ctx.font = `bold ${Math.round(t.fontSize * t.scale)}px "Fredoka", "M PLUS Rounded 1c", sans-serif`;
      ctx.textAlign = 'center';

      // Text Stroke & Shadow
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.strokeText(t.text, t.x, t.y);

      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    });
    ctx.restore();
  }

  drawStar(ctx, cx, cy, spikes, outerRadius, innerRadius) {
    let rot = (Math.PI / 2) * 3;
    let x = cx;
    let y = cy;
    let step = Math.PI / spikes;

    ctx.beginPath();
    ctx.moveTo(cx, cy - outerRadius);
    for (let i = 0; i < spikes; i++) {
      x = cx + Math.cos(rot) * outerRadius;
      y = cy + Math.sin(rot) * outerRadius;
      ctx.lineTo(x, y);
      rot += step;

      x = cx + Math.cos(rot) * innerRadius;
      y = cy + Math.sin(rot) * innerRadius;
      ctx.lineTo(x, y);
      rot += step;
    }
    ctx.lineTo(cx, cy - outerRadius);
    ctx.closePath();
    ctx.fill();
  }

  drawHeart(ctx, x, y, size) {
    ctx.beginPath();
    let topCurveHeight = size * 0.3;
    ctx.moveTo(x, y + topCurveHeight);
    // top left curve
    ctx.bezierCurveTo(
      x, y, 
      x - size / 2, y, 
      x - size / 2, y + topCurveHeight
    );
    // bottom left curve
    ctx.bezierCurveTo(
      x - size / 2, y + (size + topCurveHeight) / 2, 
      x, y + (size + topCurveHeight) / 1.2, 
      x, y + size
    );
    // bottom right curve
    ctx.bezierCurveTo(
      x, y + (size + topCurveHeight) / 1.2, 
      x + size / 2, y + (size + topCurveHeight) / 2, 
      x + size / 2, y + topCurveHeight
    );
    // top right curve
    ctx.bezierCurveTo(
      x + size / 2, y, 
      x, y, 
      x, y + topCurveHeight
    );
    ctx.closePath();
    ctx.fill();
  }
}

const particleSystem = new ParticleSystem();
