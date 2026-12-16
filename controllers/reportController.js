import Order from "../models/Order.js";

export const getRevenue = async (req, res) => {
  try {
    const [summary] = await Order.aggregate([
      {
        $lookup: {
          from: "products",
          localField: "productId",
          foreignField: "_id",
          as: "product",
        },
      },
      { $unwind: "$product" },
      {
        $group: {
          _id: null,
          totalRevenue: {
            $sum: { $multiply: ["$quantity", "$product.price"] },
          },
        },
      },
    ]);

    return res.status(200).json({ 
      totalRevenue: summary ? summary.totalRevenue : 0 
    });
  } catch (error) {
    return res.status(500).json({ 
      message: "failed to calculate revenue", 
      error: error.message 
    });
  }
};

export const getTopCustomers = async (req, res) => {
  try {
    const customers = await Order.aggregate([
      {
        $lookup: {
          from: "users",
          localField: "userId",
          foreignField: "_id",
          as: "customer",
        },
      },
      { $unwind: "$customer" },
      { $match: { "customer.role": "customer" } },
      {
        $lookup: {
          from: "products",
          localField: "productId",
          foreignField: "_id",
          as: "product",
        },
      },
      { $unwind: "$product" },
      {
        $group: {
          _id: "$userId",
          name: { $first: "$customer.name" },
          email: { $first: "$customer.email" },
          totalSpent: {
            $sum: { $multiply: ["$quantity", "$product.price"] },
          },
        },
      },
      { $sort: { totalSpent: -1, _id: 1 } },
      { $limit: 3 },
      {
        $project: {
          _id: 1,
          name: 1,
          email: 1,
          totalSpent: 1,
        },
      },
    ]);

    return res.status(200).json(customers);
  } catch (error) {
    return res.status(500).json({
      message: "failed to calculate top customers",
      error: error.message,
    });
  }
};
