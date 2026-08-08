const BlogPost = require("../models/BlogPost");
const Category = require("../models/Category");
const { sendSuccess } = require("../utils/sendResponse");

const getStats = async (req, res, next) => {
  try {
    const [
      totalPosts,
      publishedPosts,
      draftPosts,
      totalCategories,
      featuredPosts,
      recentPosts
    ] = await Promise.all([
      BlogPost.countDocuments(),
      BlogPost.countDocuments({ status: "published" }),
      BlogPost.countDocuments({ status: "draft" }),
      Category.countDocuments(),
      BlogPost.countDocuments({ featured: true }),
      BlogPost.find().sort("-updatedAt").limit(5).populate("category")
    ]);

    return sendSuccess(res, {
      totalPosts,
      publishedPosts,
      draftPosts,
      totalCategories,
      featuredPosts,
      recentPosts: recentPosts.map((post) => post.toDTO())
    });
  } catch (error) {
    return next(error);
  }
};

const getSeoAudit = async (req, res, next) => {
  try {
    const posts = await BlogPost.find({ status: "published" }).sort({ lastModifiedAt: -1, updatedAt: -1 }).populate("category");
    const auditedPosts = posts
      .map((post) => {
        const dto = post.toDTO();

        return {
          id: dto.id,
          title: dto.title,
          slug: dto.slug,
          category: dto.category,
          publishedAt: dto.publishedAt,
          lastModifiedAt: dto.lastModifiedAt,
          viewCount: dto.viewCount,
          warnings: dto.seoWarnings
        };
      })
      .filter((post) => post.warnings.length > 0);

    return sendSuccess(res, {
      totalPublished: posts.length,
      postsWithWarnings: auditedPosts.length,
      posts: auditedPosts
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getStats,
  getSeoAudit
};
