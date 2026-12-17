package com.anatoflow.app;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;

import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.PurchasesUpdatedListener;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONException;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@CapacitorPlugin(name = "PlayBilling")
public class PlayBillingPlugin extends Plugin implements PurchasesUpdatedListener {

    private BillingClient billingClient;
    private final Map<String, ProductDetails> productDetailsCache = new ConcurrentHashMap<>();
    private final Object lock = new Object();
    @Nullable
    private PluginCall pendingPurchaseCall;
    @Nullable
    private String pendingProductId;

    @Override
    public void load() {
        initBillingClient();
    }

    private synchronized void initBillingClient() {
        if (billingClient != null) {
            return;
        }
        billingClient = BillingClient.newBuilder(getContext())
            .setListener(this)
            .enablePendingPurchases(
                PendingPurchasesParams.newBuilder()
                    .enableOneTimeProducts()
                    .build()
            )
            .build();
    }

    private interface ReadyCallback {
        void onReady();
    }

    private interface ErrorCallback {
        void onError(String message);
    }

    private void ensureConnected(ReadyCallback callback, ErrorCallback onError) {
        initBillingClient();
        if (billingClient.isReady()) {
            callback.onReady();
            return;
        }

        billingClient.startConnection(new BillingClientStateListener() {
            @Override
            public void onBillingSetupFinished(@NonNull BillingResult billingResult) {
                if (billingResult.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                    callback.onReady();
                } else {
                    onError.onError("Google Play Billing unavailable: " + billingResult.getDebugMessage());
                }
            }

            @Override
            public void onBillingServiceDisconnected() {
                // Reconnect is handled automatically on the next ensureConnected invocation
            }
        });
    }

    @PluginMethod
    public void queryProducts(PluginCall call) {
        JSArray rawIds = call.getArray("productIds");
        if (rawIds == null || rawIds.length() == 0) {
            JSObject empty = new JSObject();
            empty.put("products", new JSArray());
            call.resolve(empty);
            return;
        }

        List<QueryProductDetailsParams.Product> productList = new ArrayList<>();
        for (int i = 0; i < rawIds.length(); i++) {
            try {
                String id = rawIds.getString(i);
                if (id != null && !id.trim().isEmpty()) {
                    productList.add(
                        QueryProductDetailsParams.Product.newBuilder()
                            .setProductId(id.trim())
                            .setProductType(BillingClient.ProductType.INAPP)
                            .build()
                    );
                }
            } catch (JSONException ignored) {
            }
        }

        if (productList.isEmpty()) {
            JSObject empty = new JSObject();
            empty.put("products", new JSArray());
            call.resolve(empty);
            return;
        }

        ensureConnected(() -> {
            QueryProductDetailsParams params = QueryProductDetailsParams.newBuilder()
                .setProductList(productList)
                .build();

            billingClient.queryProductDetailsAsync(params, (billingResult, productDetailsList) -> {
                if (billingResult.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                    call.reject("Failed to query Google Play products: " + billingResult.getDebugMessage());
                    return;
                }

                JSArray items = new JSArray();
                if (productDetailsList != null) {
                    for (ProductDetails pd : productDetailsList) {
                        productDetailsCache.put(pd.getProductId(), pd);
                        items.put(serializeProductDetails(pd));
                    }
                }
                JSObject result = new JSObject();
                result.put("products", items);
                call.resolve(result);
            });
        }, call::reject);
    }

    @PluginMethod
    public void purchaseProduct(PluginCall call) {
        String productId = call.getString("productId");
        String obfuscatedAccountId = call.getString("obfuscatedAccountId");
        if (productId == null || productId.trim().isEmpty()) {
            call.reject("productId is required");
            return;
        }
        String normalizedId = productId.trim();

        synchronized (lock) {
            if (pendingPurchaseCall != null) {
                call.reject("Another Google Play purchase is already in progress");
                return;
            }
            pendingPurchaseCall = call;
            pendingProductId = normalizedId;
        }

        ensureConnected(() -> {
            ProductDetails cached = productDetailsCache.get(normalizedId);
            if (cached != null) {
                launchBillingFlow(cached, obfuscatedAccountId);
                return;
            }

            QueryProductDetailsParams.Product product = QueryProductDetailsParams.Product.newBuilder()
                .setProductId(normalizedId)
                .setProductType(BillingClient.ProductType.INAPP)
                .build();
            QueryProductDetailsParams params = QueryProductDetailsParams.newBuilder()
                .setProductList(Collections.singletonList(product))
                .build();

            billingClient.queryProductDetailsAsync(params, (billingResult, list) -> {
                if (billingResult.getResponseCode() != BillingClient.BillingResponseCode.OK
                    || list == null
                    || list.isEmpty()) {
                    rejectPendingPurchase("Product not found in Google Play Console: " + normalizedId);
                    return;
                }
                ProductDetails fetched = list.get(0);
                productDetailsCache.put(fetched.getProductId(), fetched);
                launchBillingFlow(fetched, obfuscatedAccountId);
            });
        }, this::rejectPendingPurchase);
    }

    private void launchBillingFlow(ProductDetails productDetails, @Nullable String obfuscatedAccountId) {
        if (getActivity() == null) {
            rejectPendingPurchase("Activity unavailable to launch Google Play Billing");
            return;
        }

        BillingFlowParams.ProductDetailsParams detailsParams =
            BillingFlowParams.ProductDetailsParams.newBuilder()
                .setProductDetails(productDetails)
                .build();

        BillingFlowParams.Builder flowBuilder = BillingFlowParams.newBuilder()
            .setProductDetailsParamsList(Collections.singletonList(detailsParams));

        if (obfuscatedAccountId != null && !obfuscatedAccountId.trim().isEmpty()) {
            flowBuilder.setObfuscatedAccountId(obfuscatedAccountId.trim());
        }

        BillingFlowParams flowParams = flowBuilder.build();
        getActivity().runOnUiThread(() -> {
            BillingResult launchResult = billingClient.launchBillingFlow(getActivity(), flowParams);
            if (launchResult.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                rejectPendingPurchase("Could not open Google Play checkout: " + launchResult.getDebugMessage());
            }
        });
    }

    @Override
    public void onPurchasesUpdated(@NonNull BillingResult billingResult, @Nullable List<Purchase> purchases) {
        int code = billingResult.getResponseCode();
        if (code == BillingClient.BillingResponseCode.OK && purchases != null && !purchases.isEmpty()) {
            Purchase matched = null;
            for (Purchase p : purchases) {
                if (pendingProductId != null && p.getProducts().contains(pendingProductId)) {
                    matched = p;
                    break;
                }
            }
            if (matched == null) {
                matched = purchases.get(0);
            }

            if (matched.getPurchaseState() == Purchase.PurchaseState.PENDING) {
                rejectPendingPurchase("Purchase is pending payment confirmation in Google Play.");
                return;
            }
            if (matched.getPurchaseState() != Purchase.PurchaseState.PURCHASED) {
                rejectPendingPurchase("Purchase did not enter purchased state.");
                return;
            }

            JSObject payload = serializePurchase(matched);
            PluginCall activeCall = clearPendingPurchaseCall();
            if (activeCall != null) {
                activeCall.resolve(payload);
            }
            return;
        }

        if (code == BillingClient.BillingResponseCode.USER_CANCELED) {
            rejectPendingPurchase("Purchase cancelled.");
        } else {
            rejectPendingPurchase("Google Play payment failed: " + billingResult.getDebugMessage());
        }
    }

    @PluginMethod
    public void queryPurchases(PluginCall call) {
        ensureConnected(() -> {
            QueryPurchasesParams params = QueryPurchasesParams.newBuilder()
                .setProductType(BillingClient.ProductType.INAPP)
                .build();

            billingClient.queryPurchasesAsync(params, (billingResult, purchasesList) -> {
                if (billingResult.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                    call.reject("Failed to query past purchases: " + billingResult.getDebugMessage());
                    return;
                }

                JSArray items = new JSArray();
                if (purchasesList != null) {
                    for (Purchase p : purchasesList) {
                        if (p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) {
                            items.put(serializePurchase(p));
                        }
                    }
                }
                JSObject result = new JSObject();
                result.put("purchases", items);
                call.resolve(result);
            });
        }, call::reject);
    }

    @PluginMethod
    public void acknowledgePurchase(PluginCall call) {
        String purchaseToken = call.getString("purchaseToken");
        if (purchaseToken == null || purchaseToken.trim().isEmpty()) {
            call.reject("purchaseToken is required");
            return;
        }

        ensureConnected(() -> {
            AcknowledgePurchaseParams ackParams = AcknowledgePurchaseParams.newBuilder()
                .setPurchaseToken(purchaseToken.trim())
                .build();

            billingClient.acknowledgePurchase(ackParams, billingResult -> {
                if (billingResult.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                    JSObject res = new JSObject();
                    res.put("acknowledged", true);
                    call.resolve(res);
                } else {
                    call.reject("Acknowledge failed: " + billingResult.getDebugMessage());
                }
            });
        }, call::reject);
    }

    @Nullable
    private PluginCall clearPendingPurchaseCall() {
        synchronized (lock) {
            PluginCall active = pendingPurchaseCall;
            pendingPurchaseCall = null;
            pendingProductId = null;
            return active;
        }
    }

    private void rejectPendingPurchase(String message) {
        PluginCall active = clearPendingPurchaseCall();
        if (active != null) {
            active.reject(message);
        }
    }

    private JSObject serializeProductDetails(ProductDetails pd) {
        JSObject obj = new JSObject();
        obj.put("productId", pd.getProductId());
        obj.put("title", pd.getTitle());
        obj.put("description", pd.getDescription());
        ProductDetails.OneTimePurchaseOfferDetails offer = pd.getOneTimePurchaseOfferDetails();
        if (offer != null) {
            obj.put("formattedPrice", offer.getFormattedPrice());
            obj.put("priceAmountMicros", offer.getPriceAmountMicros());
            obj.put("priceCurrencyCode", offer.getPriceCurrencyCode());
        } else {
            obj.put("formattedPrice", "");
        }
        return obj;
    }

    private JSObject serializePurchase(Purchase p) {
        JSObject obj = new JSObject();
        String firstProduct = p.getProducts().isEmpty() ? "" : p.getProducts().get(0);
        obj.put("productId", firstProduct);
        obj.put("purchaseToken", p.getPurchaseToken());
        obj.put("orderId", p.getOrderId());
        obj.put("purchaseTime", p.getPurchaseTime());
        obj.put("purchaseState", p.getPurchaseState());
        obj.put("isAcknowledged", p.isAcknowledged());
        return obj;
    }
}
