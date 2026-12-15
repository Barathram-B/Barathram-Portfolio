import React, { useEffect, useRef } from 'react';
const BubbleBackground = () => {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationFrameId;
    // Set canvas dimensions
    const resizeCanvas = () => {
      if (canvas.parentElement) {
        canvas.width = canvas.parentElement.clientWidth;
        canvas.height = canvas.parentElement.clientHeight;
      } else {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      }
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    // Bubble configuration
    const bubbles = [];
    const bubbleCount = 45; // balanced for visual appeal and performance
    class Bubble {
      constructor() {
        this.reset(true);
      }
      reset(initAtRandomY = false) {
        this.radius = Math.random() * 8 + 3; // small bubbles (3px to 11px)
        this.x = Math.random() * canvas.width;
        // If initializing, scatter across screen height, otherwise start from bottom
        this.y = initAtRandomY ? Math.random() * canvas.height : canvas.height + this.radius + 10;
        this.speedY = -(Math.random() * 0.4 + 0.15); // slow upward drift
        this.wobbleSpeed = Math.random() * 0.02 + 0.005;
        this.wobbleDistance = Math.random() * 2 + 0.5;
        this.wobbleAngle = Math.random() * Math.PI * 2;
        this.opacity = Math.random() * 0.35 + 0.15; // subtle transparency
        
        // Pick glowing violet/indigo color scheme
        const colors = [
          'rgba(148, 0, 211, ', // Darkviolet
          'rgba(168, 85, 247, ', // Purple
          'rgba(126, 34, 206, ', // Purple-700
          'rgba(99, 102, 241, '  // Indigo
        ];
        this.colorBase = colors[Math.floor(Math.random() * colors.length)];
      }
      update() {
        this.y += this.speedY;
        this.wobbleAngle += this.wobbleSpeed;
        this.x += Math.sin(this.wobbleAngle) * this.wobbleDistance * 0.05;
        // Reset bubble when it moves off-screen
        if (this.y < -this.radius || this.x < -this.radius || this.x > canvas.width + this.radius) {
          this.reset(false);
        }
      }
      draw() {
        ctx.beginPath();
        // Create glowing radial gradient for bubble look
        const gradient = ctx.createRadialGradient(
          this.x, this.y, 0,
          this.x, this.y, this.radius
        );
        gradient.addColorStop(0, `${this.colorBase}${this.opacity * 0.4})`);
        gradient.addColorStop(0.7, `${this.colorBase}${this.opacity * 0.8})`);
        gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
        
        ctx.fillStyle = gradient;
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        // Subtle outline to make it look like a bubble
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `${this.colorBase}${this.opacity * 0.35})`;
        ctx.lineWidth = 0.5;
        ctx.stroke();
      }
    }
    // Initialize bubbles
    for (let i = 0; i < bubbleCount; i++) {
      bubbles.push(new Bubble());
    }
    // Animation Loop
    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      // Draw and update bubbles
      bubbles.forEach((bubble) => {
        bubble.update();
        bubble.draw();
      });
      animationFrameId = requestAnimationFrame(render);
    };
    render();
    return () => {
      window.removeEventListener('resize', resizeCanvas);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);
  return (
    <canvas 
      ref={canvasRef} 
      className="absolute inset-0 w-full h-full pointer-events-none z-0 bg-transparent"
    />
  );
};
export default BubbleBackground;
