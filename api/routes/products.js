const express = require("express");
const router = express.Router();
const productController = require("../controllers/product");

router.get("/products", productController.getAllProducts);
router.get("/products/:id", productController.getProductById);
router.get("/products/count", productController.getProductsCount);
router.delete("/products/:id", productController.deleteProduct);
router.put("/products/:id", productController.updateProduct);
router.post("/products", productController.createProduct);

module.exports = router;