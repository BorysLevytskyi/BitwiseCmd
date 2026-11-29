import { render } from '@testing-library/react';
import WhatsNewResultView from './WhatsNewResultView';

describe('WhatsNewResultView', () => {
    it('renders every entry with a date and no nested paragraphs', () => {
        const { container } = render(<WhatsNewResultView />);

        const items = container.querySelectorAll('.changelog .item');
        expect(items.length).toBeGreaterThan(10);
        items.forEach(item => expect(item.querySelector('.date')?.textContent).toBeTruthy());

        expect(container.querySelectorAll('p p, p ul').length).toBe(0);
        expect(container.querySelectorAll('.item-new').length).toBe(1);
    });
});
