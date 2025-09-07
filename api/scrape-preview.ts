import * as cheerio from 'cheerio';
import robotsParser from 'robots-parser';

async function getRobotsTxt(url) {
    const robotsUrl = new URL('/robots.txt', url).href;
    const res = await fetch(robotsUrl);
    return res.text();
}

// Scraping and preview logic
export default async function handler(req, res) {
    const { url } = req.body;

    if (!url) {
        return res.status(400).json({ error: 'URL is required' });
    }

    try {
        // Fetch the robots.txt and check if scraping is allowed
        const robotsTxt = await getRobotsTxt(url);

        const robots = robotsParser(url, robotsTxt);

        if (!robots.isAllowed(url, 'my-user-agent')) {
            return res.status(403).json({ error: 'This site does not allow scraping.' });
        }

        // Fetch the page content
        const pageRes = await fetch(url);
        
        const html = await pageRes.text();

        // Parse the HTML with Cheerio
        const $ = cheerio.load(html);

        const text = $('article').first().find('section[name="articleBody"]').text();

        let cleanedText = text.trim().replace(/\s+/g, ' ').replace(/ +/g, ' '); // Remove extra spaces
        cleanedText = cleanedText.replace(/&lt;style&gt;[\s\S]*?&lt;\/style&gt;/, ''); // Remove style tags
        cleanedText = cleanedText.replace(/&lt;script&gt;[\s\S]*?&lt;\/script&gt;/, ''); // Remove script tags
        cleanedText = cleanedText.replace(/&lt;noscript&gt;[\s\S]*?&lt;\/noscript&gt;/, ''); // Remove noscript tags
        cleanedText = cleanedText.replace(/&lt;iframe&gt;[\s\S]*?&lt;\/iframe&gt;/, ''); // Remove iframe tags
        cleanedText = cleanedText.replace(/&lt;svg&gt;[\s\S]*?&lt;\/svg&gt;/, ''); // Remove svg tags
        cleanedText = cleanedText.replace(/&lt;video&gt;[\s\S]*?&lt;\/video&gt;/, ''); // Remove video tags
        cleanedText = cleanedText.replace(/&lt;audio&gt;[\s\S]*?&lt;\/audio&gt;/, ''); // Remove audio tags
        cleanedText = cleanedText.replace(/&lt;canvas&gt;[\s\S]*?&lt;\/canvas&gt;/, ''); // Remove canvas tags    
        cleanedText = cleanedText.replace(/&lt;picture&gt;[\s\S]*?&lt;\/picture&gt;/, ''); // Remove picture tags
        cleanedText = cleanedText.replace(/&lt;embed&gt;[\s\S]*?&lt;\/embed&gt;/, ''); // Remove embed tags
        cleanedText = cleanedText.replace(/&lt;object&gt;[\s\S]*?&lt;\/object&gt;/, ''); // Remove object tags
        cleanedText = cleanedText.replace(/&lt;source&gt;[\s\S]*?&lt;\/source&gt;/, ''); // Remove source tags
        // Remove css entities
        cleanedText = cleanedText.replace(/\.css-[a-zA-Z0-9]+{[^}]*}/g, '');

        // Remove js entities
        cleanedText = cleanedText.replace(/window\.registerInteractive && window\.registerInteractive\("\d{13,}"\);.*$/s, '');

        // Respond with preview text
        return res.status(200).json({ preview: text });
    } catch (error) {
        console.error('Error scraping:', error);
        return res.status(500).json({ error: 'An error occurred during scraping' });
    }
}