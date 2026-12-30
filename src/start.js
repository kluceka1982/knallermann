/**
 * The first code on the page. It is tiny, so the loading screen shows at once,
 * while the browser still fetches Phaser and the game itself.
 */
import { loading } from './loading/LoadingScreen.js';

loading.show();

import('./main.js')
    .then(() => loading.report('code', 1))
    .catch((error) =>
    {
        console.error(error);
        loading.fail();
    });
