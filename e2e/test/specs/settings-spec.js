import { MainPage } from '../pageobjects/main.page.js';

describe('settings gear', () => {

    beforeAll(async () => {
        await MainPage.open();
    });

    it('opens and closes the settings pane', async () => {
        // A real click: WebDriver refuses it when another element, such as the input, covers the gear.
        const gear = await $('.settings-button button');
        const settings = await $('#settings');

        await gear.click();
        await expect(settings).toBeDisplayed();

        await gear.click();
        await expect(settings).not.toBeExisting();
    });
});
