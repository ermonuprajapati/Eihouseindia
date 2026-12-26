import { getPublishedPostsPaginated } from '@/modules/posts/post-service';
import { filterPublishedPosts, type SearchFilters } from '@/modules/search/search-filters';
import type { Post } from '@/types';

export { filterPublishedPosts, type SearchFilters };

export interface SearchSuggestion {
  title: string;
  slug: string;
  categoryName: string;
}

export interface SearchProvider {
  searchPublishedPosts(filters: SearchFilters): Promise<Post[]>;
  getSuggestions(prefix: string): Promise<SearchSuggestion[]>;
}

/**
 * Firestore-compatible search provider.
 * Fetches strictly PUBLISHED posts (never drafts/pending/rejected) and filters across
 * title, excerpt, category, tags, and author fields. Designed behind SearchProvider so
 * Algolia, Typesense, or Meilisearch can replace this implementation later without UI changes.
 */
export class FirestoreSearchProvider implements SearchProvider {
  async searchPublishedPosts(filters: SearchFilters): Promise<Post[]> {
    let posts: Post[] = [];
    try {
      const res = await getPublishedPostsPaginated({ pageSize: 100 });
      posts = res.posts;
    } catch {
      posts = [];
    }
    return filterPublishedPosts(posts, filters);
  }

  async getSuggestions(prefix: string): Promise<SearchSuggestion[]> {
    const q = prefix.trim().toLowerCase();
    if (q.length < 2) return [];
    const matches = await this.searchPublishedPosts({ query: q, limit: 6 });
    return matches.map((post) => ({
      title: post.title,
      slug: post.slug,
      categoryName: post.categoryName || 'Technology',
    }));
  }
}

export const searchProvider: SearchProvider = new FirestoreSearchProvider();
