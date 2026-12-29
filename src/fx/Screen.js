/** Light and post-processing for one scene: a small light map plus one pass over the picture. */
import Phaser from 'phaser';
import { HEIGHT, WIDTH } from '../view/screen.js';
import { LIGHT_MAP, LOGO, MAX_LIGHTS, MAX_WAVES, SCREEN } from './shaders.js';

const { BaseFilterShader } = Phaser.Renderer.WebGL.RenderNodes;

class ScreenNode extends BaseFilterShader
{
    constructor (manager)
    {
        super('KnallScreen', manager, null, SCREEN);
    }

    setupTextures (controller, textures)
    {
        textures[1] = controller.fx.map.glTexture;
    }

    setupUniforms ({ fx })
    {
        const set = (name, value) => this.programManager.setUniform(name, value);

        set('uLightMap', 1);
        set('uWaves[0]', fx.waveData);
        set('uWaveCount', fx.waves.length);
        set('uBloom', fx.bloom);
        set('uGlowArea', fx.glowArea);
        set('uVignette', fx.vignette);
    }
}

class LogoNode extends BaseFilterShader
{
    constructor (manager)
    {
        super('KnallLogo', manager, null, LOGO);
    }

    setupUniforms (controller)
    {
        this.programManager.setUniform('uTime', controller.game.loop.getDuration());
    }
}

/** Nodes belong to the game and stay, so they are registered once. */
export function registerNodes ({ renderer: { renderNodes } })
{
    for (const [ name, node ] of [ [ 'KnallScreen', ScreenNode ], [ 'KnallLogo', LogoNode ] ])
    {
        if (!renderNodes.hasNode(name))
        {
            renderNodes.addNodeConstructor(name, node);
        }
    }
}

export class Screen
{
    /** @param {object} look { ambient: [r, g, b], area: [left, top, right, bottom], glowArea, bloom, vignette } */
    constructor (scene, { ambient = [ 1, 1, 1 ], area = [ 0, 0, WIDTH, HEIGHT ], glowArea = area, bloom = 0.1, vignette = 0.5 } = {})
    {
        this.ambient = ambient;
        this.area = area;
        this.glowArea = glowArea;
        this.bloom = bloom;
        this.vignette = vignette;
        this.count = 0;
        this.lights = new Float32Array(MAX_LIGHTS * 4);
        this.colors = new Float32Array(MAX_LIGHTS * 4);
        this.waves = [];
        this.waveData = new Float32Array(MAX_WAVES * 4);

        this.map = scene.add.shader({
            name: 'KnallLightMap',
            fragmentSource: LIGHT_MAP,
            setupUniforms: (set) =>
            {
                set('uLights[0]', this.lights);
                set('uColors[0]', this.colors);
                set('uCount', this.count);
                set('uAmbient', this.ambient);
                set('uArea', this.area);
            }
        }, 0, 0, WIDTH, HEIGHT).setRenderToTexture();

        const camera = scene.cameras.main;
        const controller = new Phaser.Filters.Controller(camera, 'KnallScreen');

        controller.fx = this;
        camera.filters.external.add(controller);
    }

    /** Call before adding this frame's lights. */
    begin (delta)
    {
        this.count = 0;
        this.waves = this.waves.filter((wave) => (wave.age += delta) < wave.life);
        this.waves.forEach(({ x, y, reach, power, age, life }, i) =>
        {
            const t = age / life;

            this.waveData.set([ x, y, reach * (1 - (1 - t) ** 2), power * (1 - t) ], i * 4);
        });
    }

    light (x, y, radius, [ r, g, b ], strength = 1)
    {
        if (this.count < MAX_LIGHTS)
        {
            this.lights.set([ x, y, radius, 0 ], this.count * 4);
            this.colors.set([ r * strength, g * strength, b * strength, 0 ], this.count * 4);
            this.count++;
        }
    }

    /** A ring which bends the picture. Of too many, the weakest gives way. */
    wave (x, y, reach, power, life)
    {
        this.waves.push({ x, y, reach, power, life, age: 0 });

        if (this.waves.length > MAX_WAVES)
        {
            this.waves.sort((a, b) => b.power * (1 - b.age / b.life) - a.power * (1 - a.age / a.life)).length = MAX_WAVES;
        }
    }
}

/** A shader picture on the virtual screen. Its light is added to what lies below. */
export function addShader (scene, name, fragmentSource, { x = 0, y = 0, width = WIDTH, height = HEIGHT, depth = 0 }, uniforms = () => ({}))
{
    return scene.add.shader({
        name,
        fragmentSource,
        setupUniforms: (set) =>
        {
            set('uTime', scene.game.loop.getDuration() % 3600);
            set('uSize', [ width, height ]);
            Object.entries(uniforms()).forEach(([ key, value ]) => set(key, value));
        }
    }, x, y, width, height).setOrigin(0).setDepth(depth);
}

/** Firelight never stands still. */
export const flicker = (time, seed = 0) => 1 + Math.sin(time * 0.011 + seed) * 0.05 + Math.sin(time * 0.023 + seed * 2.3) * 0.05 + Math.sin(time * 0.005 + seed * 4.1) * 0.04;
