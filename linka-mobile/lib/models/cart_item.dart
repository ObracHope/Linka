class CartItem {
  final String productId;
  final String title;
  final double price;
  int quantity;
  final String? image;

  CartItem({
    required this.productId,
    required this.title,
    required this.price,
    this.quantity = 1,
    this.image,
  });

  Map<String, dynamic> toJson() => {
        'product_id': productId,
        'title': title,
        'price': price,
        'quantity': quantity,
        'image': image,
      };

  factory CartItem.fromJson(Map<String, dynamic> json) => CartItem(
        productId: json['product_id'] as String,
        title: json['title'] as String,
        price: (json['price'] as num).toDouble(),
        quantity: json['quantity'] as int? ?? 1,
        image: json['image'] as String?,
      );
}
