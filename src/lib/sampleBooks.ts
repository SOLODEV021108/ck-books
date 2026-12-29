import type { BookItem } from '../types';

export const SAMPLE_CLASSICS: BookItem[] = [
  {
    id: 'sample:scandal-in-bohemia',
    title: 'A Scandal in Bohemia',
    authors: ['Arthur Conan Doyle'],
    publishedDate: '1891-07',
    publishedYear: 1891,
    language: 'en',
    categories: ['Mystery', 'Detective', 'Fiction'],
    description:
      'Sherlock Holmes matches wits with Irene Adler — "the woman" — in the celebrated opening story of The Adventures of Sherlock Holmes. Included offline for instant Kindle reading.',
    cover: 'https://covers.openlibrary.org/b/isbn/9780486282114-L.jpg',
    mediaType: 'ebook',
    provider: 'sample',
    accessStatus: 'Read Free',
    rating: 4.5,
    ratingsCount: 12400,
    downloads: 185000,
    sampleChapters: [
      {
        title: 'Chapter I — The Mysterious Note',
        paragraphs: [
          'To Sherlock Holmes she is always the woman. I have seldom heard him mention her under any other name. In his eyes she eclipses and predominates the whole of her sex. It was not that he felt any emotion akin to love for Irene Adler. All emotions, and that one particularly, were abhorrent to his cold, precise but admirably balanced mind.',
          'He was, I take it, the most perfect reasoning and observing machine that the world has seen, but as a lover he would have placed himself in a false position. He never spoke of the softer passions, save with a gibe and a sneer. They were admirable things for the observer—excellent for drawing the veil from men’s motives and actions.',
          'One night—it was on the twentieth of March, 1888—I was returning from a journey to a patient, when my way led me through Baker Street. As I passed the well-remembered door, I was seized with a keen desire to see Holmes again, and to know how he was employing his extraordinary powers.',
          '“You see, Watson,” he explained, “it is a capital mistake to theorize before one has data. Insensibly one begins to twist facts to suit theories, instead of theories to suit facts. But this note—it arrived by the last post, undated, and without either signature or address.”',
          '“Peculiar—that is the very word,” said Holmes. “It is not an English paper at all. Hold it up to the light. It was woven in Bohemia, and the writer is almost certainly German. Notice the peculiar construction of the sentence: ‘This account of you we have from all quarters received.’ A Frenchman or Russian could not have written that. It is the German who is so uncourteous to his verbs.”',
        ],
      },
      {
        title: 'Chapter II — The King of Bohemia',
        paragraphs: [
          'Even as Holmes spoke there came a sharp sound of horses’ hoofs and grating wheels against the curb, followed by a sharp pull at the bell. A man entered who could hardly have been less than six feet six inches in height, with the chest and limbs of a Hercules.',
          '“Pray take a seat,” said Holmes. “This is my friend and colleague, Dr. Watson, who is occasionally good enough to help me in my cases. Whom have I the honour to address?”',
          '“You may address me as the Count Von Kramm, a Bohemian nobleman.”',
          '“If Your Majesty would condescend to state your case,” Holmes remarked quietly, “I should be better able to advise you.”',
          'The masked visitor sprang from his chair and tore the disguise away. “You are right! I am Wilhelm Gottsreich Sigismond von Ormstein, Grand Duke of Cassel-Felstein, and hereditary King of Bohemia.”',
        ],
      },
      {
        title: 'Chapter III — Outwitted',
        paragraphs: [
          'Through a staged commotion and a harmless smoke-rocket outside Briony Lodge, Holmes watched where Irene Adler instinctively reached to safeguard her treasured photograph.',
          'Yet the following morning the house stood empty. Upon the mahogany table rested a single photograph and a crisp letter addressed directly to Sherlock Holmes, Esq.',
          '“My dear Mr. Sherlock Holmes,” it read. “You really did it very well. Until after the alarm of fire, I had not a suspicion. Then I dressed in walking clothes and followed you right back to Baker Street—and even wished you good-night!”',
          'And that was how the best plans of Mr. Sherlock Holmes were beaten by a woman’s wit—and ever since, he speaks of Irene Adler only under the honourable title of the woman.',
        ],
      },
    ],
  },
];
