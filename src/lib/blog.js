// Number of posts on each page of the blog list.
export const POSTS_PER_PAGE = 5

export const paginate = (posts, page) => ({
  initialDisplayPosts: posts.slice(POSTS_PER_PAGE * (page - 1), POSTS_PER_PAGE * page),
  pagination: { currentPage: page, totalPages: Math.ceil(posts.length / POSTS_PER_PAGE) },
})
