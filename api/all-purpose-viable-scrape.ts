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

        // const texts = $('body').text();

        // const text = $('article').first().find('section[name="articleBody"]').text();

        // Remove all script and style tags
        $('script, style, link, meta, title, head, noscript, header, footer, nav, aside, footer, address').remove();
        // $('body > *:not(article, main, section)').remove();

        // Extract the text content
        const text = $.text();

        // Remove excess whitespace and trim the text
        let cleanedText = text.trim().replace(/\s+/g, ' ').replace(/ +/g, ' ');
        cleanedText = cleanedText.trim().replace(/^\s+|\s+$/gm, '').replace(/\n\s*\n/g, '\n');

        // Remove any remaining HTML tags
        cleanedText = cleanedText.replace(/<[^>]+>/g, '');

        // Remove any remaining HTML entities
        cleanedText = cleanedText.replace(/&[^;]+;/g, '');

        // Remove any remaining newlines
        cleanedText = cleanedText.replace(/\n+/g, ' ');

        // Remove any remaining tabs
        cleanedText = cleanedText.replace(/\t+/g, ' ');

        // Remove any remaining double spaces
        cleanedText = cleanedText.replace(/\s+/g, ' ');

        //  Remove css and js
        cleanedText = cleanedText.replace(/<style>[\s\S]*?<\/style>/, '');
        cleanedText = cleanedText.replace(/<script>[\s\S]*?<\/script>/, '');

        // Remove css entities
        cleanedText = cleanedText.replace(/&lt;style&gt;[\s\S]*?&lt;\/style&gt;/, '');
        cleanedText = cleanedText.replace(/&lt;script&gt;[\s\S]*?&lt;\/script&gt;/, '');

        // Remove js entitites
        cleanedText = cleanedText.replace(/&lt;script&gt;[\s\S]*?&lt;\/script&gt;/, '');

        // Remove css entities
        cleanedText = text.replace(/\.css-[a-zA-Z0-9]+{[^}]*}/g, '');

        // Remove js entities
        cleanedText = text.replace(/window\.registerInteractive && window\.registerInteractive\("\d{13,}"\);.*$/s, '');

        // console.log(cleanedText, "cleanedText");

        // Respond with preview text
        return res.status(200).json({ preview: cleanedText });
    } catch (error) {
        console.error('Error scraping:', error);
        return res.status(500).json({ error: 'An error occurred during scraping' });
    }
}