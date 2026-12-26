import type { Post } from '@/types';

export interface SearchFilters {
  query: string;
  categorySlug?: string;
  tag?: string;
  authorUsername?: string;
  limit?: number;
}

export function filterPublishedPosts(posts: Post[], filters: SearchFilters): Post[] {
  const q = filters.query.trim().toLowerCase();
  const cat = filters.categorySlug?.trim().toLowerCase();
  const tag = filters.tag?.trim().toLowerCase();
  const author = filters.authorUsername?.trim().toLowerCase();

  const matched = posts.filter((post) => {
    if (post.status !== 'PUBLISHED') return false;
    if (cat && post.categorySlug?.toLowerCase() !== cat && post.categoryId.toLowerCase() !== cat) {
      return false;
    }
    if (tag && !post.tags.some((t) => t.toLowerCase() === tag)) {
      return false;
    }
    if (author && post.authorUsername?.toLowerCase() !== author) {
      return false;
    }
    if (!q) return true;

    const haystack = [
      post.title,
      post.excerpt,
      post.categoryName || '',
      post.authorName || '',
      post.authorUsername || '',
      post.tags.join(' '),
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(q);
  });

  return matched.slice(0, filters.limit ?? 30);
}
