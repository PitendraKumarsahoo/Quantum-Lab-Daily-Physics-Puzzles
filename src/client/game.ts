/**
 * game.ts – Phaser 4 game entry point for Quantum Lab
 * Uses Matter.js physics for the energy-core simulation.
 */
import * as Phaser from 'phaser';
import { AUTO, Game } from 'phaser';
import { Boot }        from './scenes/Boot';
import { Preloader }   from './scenes/Preloader';
import { MainMenu }    from './scenes/MainMenu';
import { QuantumLab }  from './scenes/QuantumLab';
import { GameOver }    from './scenes/GameOver';

const config: Phaser.Types.Core.GameConfig = {
  type: AUTO,
  parent: 'game-container',
  backgroundColor: '#050a1a',
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: 1024,
    height: 768,
  },
  physics: {
    default: 'matter',
    matter: {
      gravity: { x: 0, y: 0 }, // zero-gravity lab — only lab modules affect the core
      debug: false,             // flip to true for visual physics debugging
      enableSleeping: false,
    },
  },
  scene: [Boot, Preloader, MainMenu, QuantumLab, GameOver],
};

document.addEventListener('DOMContentLoaded', () => {
  new Game(config);
});
