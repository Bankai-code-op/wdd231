import { discoverItems } from '../data/discover.mjs';

const cardsContainer = document.getElementById('discover-cards');
const visitMessage = document.getElementById('visit-message');
const lastVisitKey = 'chamber-discover-last-visit';
const now = Date.now();
const previousVisit = Number(localStorage.getItem(lastVisitKey));
const hasPreviousVisit = Number.isFinite(previousVisit) && previousVisit > 0 && previousVisit <= now;

if (visitMessage) {
  if (!hasPreviousVisit) {
    visitMessage.textContent = 'Welcome! Let us know if you have any questions.';
  } else {
    const elapsed = now - previousVisit;
    if (elapsed < 24 * 60 * 60 * 1000) {
      visitMessage.textContent = 'Back so soon! Awesome!';
    } else {
      const days = Math.floor(elapsed / (24 * 60 * 60 * 1000));
      const unit = days === 1 ? 'day' : 'days';
      visitMessage.textContent = `You last visited ${days} ${unit} ago.`;
    }
  }
}

localStorage.setItem(lastVisitKey, String(now));



//createCard(item), builds one destination card from a single item in discover.mjs.
//It creates the card’s HTML elements title, photo and credit, description, address, and learn more
//button fills them with that item’s data, then returns the finished card so the script can add it to the page.
//textContent is used for the item’s text, rather than inserting it as HTML and it uses standard DOM methods to create and fill page elements, then returns the card.
function createCard(item) {
  const article = document.createElement('article');
  article.className = `discover-card discover-card--${item.id}`;

  const heading = document.createElement('h2');
  heading.textContent = item.name;

  const figure = document.createElement('figure');
  const image = document.createElement('img');
  image.src = item.image;
  image.alt = item.alt;
  image.width = 300;
  image.height = 200;
  image.loading = 'lazy';
  image.decoding = 'async';

  const caption = document.createElement('figcaption');
  const sourceLink = document.createElement('a');
  sourceLink.href = item.sourceUrl;
  sourceLink.target = '_blank';
  sourceLink.rel = 'noopener noreferrer';
  sourceLink.textContent = item.photoCredit;
  caption.append(sourceLink);
  figure.append(image, caption);

  const description = document.createElement('p');
  description.className = 'discover-description';
  description.textContent = item.description;

  const address = document.createElement('address');
  address.textContent = item.address;

  const details = document.createElement('p');
  details.className = 'discover-tip';
  details.id = `discover-tip-${item.id}`;
  details.textContent = item.tip;
  details.hidden = true;

  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'Learn More';
  button.setAttribute('aria-expanded', 'false');
  button.setAttribute('aria-controls', details.id);
  button.addEventListener('click', () => {
    const isExpanded = button.getAttribute('aria-expanded') === 'true';
    button.setAttribute('aria-expanded', String(!isExpanded));
    button.textContent = isExpanded ? 'Learn More' : 'Show Less';
    details.hidden = isExpanded;
  });

  article.append(heading, figure, description, address, button, details);
  return article;
}

if (cardsContainer) {
  cardsContainer.replaceChildren(...discoverItems.map(createCard));
}
