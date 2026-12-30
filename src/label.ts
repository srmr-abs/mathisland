// Numbers that float in the world and always face the camera. Each label keeps one picture and redraws it.

import * as THREE from 'three';

export type LabelLook = 'board' | 'good' | 'bad' | 'held';
const LOOKS: Record<LabelLook, { fill: string; edge: string; text: string }> = {
  board: { fill: '#fff3d1', edge: '#7a4a25', text: '#3b2413' },
  good: { fill: '#c9f59b', edge: '#2c7a2f', text: '#1c4d1f' },
  held: { fill: '#ffcf3f', edge: '#7a4a25', text: '#3b2413' },
  bad: { fill: '#ffc2b3', edge: '#a92f1f', text: '#6d1a0f' },
};

const H = 128;
const everyLabel = new Set<Label>();
export const FONT = '"Baloo 2", "Trebuchet MS", system-ui, sans-serif';

/** Call once the web font has arrived. */
export const redrawLabels = () => everyLabel.forEach((label) => label.draw());

export class Label {
  readonly sprite: THREE.Sprite;
  private readonly canvas = document.createElement('canvas');
  private readonly texture: THREE.CanvasTexture;
  private text = '';
  private look: LabelLook = 'board';
  private dots = false;

  /** `tall` is the height in the world. `wide` is how many times wider than tall it can get. */
  constructor(private readonly tall: number, private readonly wide = 2) {
    this.canvas.width = H * wide;
    this.canvas.height = H;
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.generateMipmaps = false;
    this.texture.minFilter = THREE.LinearFilter;
    this.sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.texture, depthTest: false, depthWrite: false, fog: false, transparent: true }));
    this.sprite.scale.set(tall * wide, tall, 1);
    this.sprite.renderOrder = 10;
    everyLabel.add(this);
  }

  /** With `dots`, the text is a number from 1 to 10, shown as that many dots. */
  set(text: string, look: LabelLook = 'board', dots = false) {
    if (text === this.text && look === this.look && dots === this.dots) return this;
    this.text = text;
    this.dots = dots;
    this.look = look;
    this.draw();
    return this;
  }

  /** Grows and shrinks the label, for a pulse. */
  scale(by: number) {
    this.sprite.scale.set(this.tall * this.wide * by, this.tall * by, 1);
  }

  draw() {
    const pen = this.canvas.getContext('2d')!;
    const { width } = this.canvas;
    const { fill, edge, text } = LOOKS[this.look];
    pen.clearRect(0, 0, width, H);
    if (this.dots) this.drawDots(pen, Number(this.text));
    else if (this.text) {
      let size = 88;
      pen.font = `800 ${size}px ${FONT}`;
      const room = width - 52;
      const long = pen.measureText(this.text).width;
      if (long > room) {
        size = Math.floor((size * room) / long);
        pen.font = `800 ${size}px ${FONT}`;
      }
      const board = Math.min(width - 10, Math.max(H - 14, pen.measureText(this.text).width + 44));
      pen.beginPath();
      pen.roundRect((width - board) / 2, 7, board, H - 14, 34);
      pen.fillStyle = fill;
      pen.fill();
      pen.lineWidth = 9;
      pen.strokeStyle = edge;
      pen.stroke();
      pen.fillStyle = text;
      pen.textAlign = 'center';
      pen.textBaseline = 'alphabetic';
      pen.fillText(this.text, width / 2, H / 2 + size * 0.33);
    }
    this.texture.needsUpdate = true;
  }

  /** Rows of five, the way a ten frame shows them, so they are quick to count. */
  private drawDots(pen: CanvasRenderingContext2D, count: number) {
    const { width } = this.canvas;
    const { fill, edge } = LOOKS[this.look];
    const board = Math.min(5, count) * 31 + 34;
    pen.beginPath();
    pen.roundRect((width - board) / 2, 7, board, H - 14, 30);
    pen.fillStyle = fill;
    pen.fill();
    pen.lineWidth = 9;
    pen.strokeStyle = edge;
    pen.stroke();
    pen.fillStyle = '#e2553f';
    for (let i = 0; i < count; i++) {
      const row = Math.floor(i / 5);
      const x = width / 2 + ((i % 5) - (Math.min(5, count) - 1) / 2) * 31;
      const y = count > 5 ? H / 2 + (row ? 18 : -18) : H / 2;
      pen.beginPath();
      pen.arc(x, y, 13, 0, Math.PI * 2);
      pen.fill();
    }
  }
}
