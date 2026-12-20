package com.medicine.kitaphana;

import android.annotation.SuppressLint;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.os.Bundle;
import android.text.Editable;
import android.text.TextWatcher;
import android.view.Gravity;
import android.view.Menu;
import android.view.View;
import android.view.ViewGroup;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.PopupWindow;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.EdgeToEdge;
import androidx.appcompat.app.AppCompatActivity;
import androidx.cardview.widget.CardView;
import androidx.constraintlayout.widget.ConstraintLayout;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.view.GravityCompat;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.drawerlayout.widget.DrawerLayout;
import androidx.recyclerview.widget.GridLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.google.android.material.floatingactionbutton.FloatingActionButton;
import com.google.android.material.navigation.NavigationView;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

public class MainActivity extends AppCompatActivity {

    public static String kitap = "";
    public static String tema = "";
    public static String searchedText = "";

    public static final String SEARCH_PREFS = "search_prefs";
    public static final String KEY_SEARCH_TEXT = "saved_search_text";

    public static final String LANG_PREFS = "language_prefs";
    public static final String KEY_LANGUAGE = "current_language";
    
    public static final String UPDATE_PREFS = "update_prefs";
    public static final String KEY_LAST_UPDATE_TEXT = "last_seen_update_text";
    
    // Edit this text whenever you want to show a new update popup to users.
    // The popup will reappear only when this text is different from what they last saw.
    public static final String CURRENT_UPDATE_TEXT = "1. 7-nji kitap goşuldy.\n2. Näsazlyklar düzedildi.\n3. Programma has-da çaltlandyryldy.";

    public static EditText searchEditText;
    ConstraintLayout main;

    DrawerLayout drawerLayout;
    NavigationView navigationView;
    ImageView burgerIcon;

    public static String currentLanguage = "TM"; // default

    private List<Book> bookList = new ArrayList<>();
    private BookAdapter bookAdapter;
    private final List<List<String>> kitapTopicsCache = new ArrayList<>();


    @SuppressLint({"MissingInflatedId", "LocalSuppress", "ScheduleExactAlarm", "NonConstantResourceId"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_main);

        ViewCompat.setOnApplyWindowInsetsListener(findViewById(R.id.main), (v, insets) -> {
            Insets systemBars = insets.getInsets(WindowInsetsCompat.Type.systemBars());
            v.setPadding(systemBars.left, systemBars.top, systemBars.right, systemBars.bottom);
            return insets;
        });

        searchEditText = findViewById(R.id.editText);
        main = findViewById(R.id.main);

        // Load saved search text
        SharedPreferences prefs = getSharedPreferences(SEARCH_PREFS, MODE_PRIVATE);
        searchedText = prefs.getString(KEY_SEARCH_TEXT, "");
        if (!searchedText.isEmpty()) {
            searchEditText.setText(searchedText);
        }

        // Load saved language
        SharedPreferences langPrefs = getSharedPreferences(LANG_PREFS, MODE_PRIVATE);
        currentLanguage = langPrefs.getString(KEY_LANGUAGE, "TM");

        preloadTopics();

        getWindow().setStatusBarColor(getColor(R.color.main_green));
        getWindow().setNavigationBarColor(getColor(R.color.main_green));

        FloatingActionButton btnAI = findViewById(R.id.btn_ai);
        btnAI.setOnClickListener(v -> {
            Intent intent = new Intent(MainActivity.this, AI_activity.class);
            startActivity(intent);
            overridePendingTransition(R.anim.fade_in, R.anim.fade_out);
        });

        FloatingActionButton btnImage = findViewById(R.id.btn_image);
        btnImage.setOnClickListener(v -> {
            Toast eRROR = Toast.makeText(MainActivity.this, "Sorry, this function isn't working due to some updates", Toast.LENGTH_SHORT);
            eRROR.show();
            /*Intent intent = new Intent(MainActivity.this, Surat.class);
            startActivity(intent);
            overridePendingTransition(R.anim.fade_in, R.anim.fade_out);*/
        });

        // Handle Photo Function visibility setting
        SharedPreferences settingsPrefs = getSharedPreferences("settings", MODE_PRIVATE);
        boolean photoHidden = settingsPrefs.getBoolean("photo_function_enabled", false);
        btnImage.setVisibility(photoHidden ? View.VISIBLE : View.GONE);


        drawerLayout = findViewById(R.id.drawer_layout);
        navigationView = findViewById(R.id.navigation_view);
        burgerIcon = findViewById(R.id.burger_icon);
        Methods.setDrawerMenuFont(navigationView, this);

        // Open drawer when burger icon is clicked
        burgerIcon.setOnClickListener(v -> {
            drawerLayout.openDrawer(GravityCompat.START);
        });

        // Handle drawer menu item clicks
        navigationView.setNavigationItemSelectedListener(item -> {
            if (item.getItemId() == R.id.nav_home) {
                drawerLayout.closeDrawer(GravityCompat.START);
                return true;
            } else if (item.getItemId() == R.id.nav_settings) {
                startActivity(new Intent(this, Settings.class));
                overridePendingTransition(R.anim.fade_in, R.anim.fade_out);
                drawerLayout.closeDrawer(GravityCompat.START);
                return true;
            } else if (item.getItemId() == R.id.nav_saved) {
                startActivity(new Intent(this, Saved.class));
                overridePendingTransition(R.anim.fade_in, R.anim.fade_out);
                drawerLayout.closeDrawer(GravityCompat.START);
                return true;
            } else if (item.getItemId() == R.id.nav_aboutapp) {
                startActivity(new Intent(this, AboutApp.class));
                overridePendingTransition(R.anim.fade_in, R.anim.fade_out);
                drawerLayout.closeDrawer(GravityCompat.START);
                return true;
            } else if (item.getItemId() == R.id.nav_aboutus) {
                startActivity(new Intent(this, AboutUs.class));
                overridePendingTransition(R.anim.fade_in, R.anim.fade_out);
                drawerLayout.closeDrawer(GravityCompat.START);
                return true;
            } else {
                return false;
            }
        });

        int resId = this.getResources().getIdentifier(("Gözle" + MainActivity.currentLanguage), "string", this.getPackageName());
        String hint = this.getString(resId);
        searchEditText.setHint(hint);

        TextView t = findViewById(R.id.kitap);
        resId = this.getResources().getIdentifier(("Kitaplar" + MainActivity.currentLanguage), "string", this.getPackageName());
        hint = this.getString(resId);
        t.setText(hint);

        updateDrawerMenuTitles();

        // Setup RecyclerView with books
        RecyclerView recyclerView = findViewById(R.id.booksRecyclerView);
        int columns = getResources().getInteger(R.integer.book_grid_columns);
        recyclerView.setLayoutManager(new GridLayoutManager(this, columns));

        bookList.clear();
        int[] drawableIds = {
                R.drawable.kitap1, R.drawable.kitap2, R.drawable.kitap3, R.drawable.kitap4,
                R.drawable.kitap5, R.drawable.kitap6, R.drawable.kitap7, R.drawable.kitap8,
                R.drawable.kitap9, R.drawable.kitap10, R.drawable.kitap11, R.drawable.kitap12,
                R.drawable.kitap1, R.drawable.kitap14, R.drawable.kitap1, R.drawable.kitap16
        };
        for (int i = 0; i < drawableIds.length; i++) {
            bookList.add(new Book(drawableIds[i], i + 1)); // bookNumber = 1..16
        }

        bookAdapter = new BookAdapter(this, bookList, bookNumber -> {
            kitap = String.valueOf(bookNumber);
            saveSearchText();
            startActivity(new Intent(MainActivity.this, ici.class));
            overridePendingTransition(R.anim.fade_in, R.anim.fade_out);
        });
        recyclerView.setAdapter(bookAdapter);

        setupSearchListener();

        // Apply initial search filter if there's saved text
        if (!searchedText.isEmpty()) {
            applySearchFilter(searchedText);
        }

        // Show update popup if the text has changed (meaning a new update is released)
        SharedPreferences updatePrefs = getSharedPreferences(UPDATE_PREFS, MODE_PRIVATE);
        String lastSeenUpdate = updatePrefs.getString(KEY_LAST_UPDATE_TEXT, "");
        if (!lastSeenUpdate.equals(CURRENT_UPDATE_TEXT)) {
            showUpdatePopup();
        }
    }
    
    @SuppressLint("MissingInflatedId")
    private void showUpdatePopup() {
        ViewGroup root = findViewById(R.id.main);
        if (root == null) return;

        View overlay = new View(this);
        overlay.setBackgroundColor(Color.parseColor("#80000000"));
        root.addView(overlay, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        // Dim background
        root.setBackgroundColor(ContextCompat.getColor(this, R.color.blured_main_green));
        getWindow().setStatusBarColor(getColor(R.color.blured_main_green));
        getWindow().setNavigationBarColor(getColor(R.color.blured_main_green));

        View popupView = getLayoutInflater().inflate(R.layout.popup_updates, null);
        
        // Set the update text dynamically from our constant
        TextView tvDescription = popupView.findViewById(R.id.update_description);
        if (tvDescription != null) {
            tvDescription.setText(CURRENT_UPDATE_TEXT);
        }

        float density = getResources().getDisplayMetrics().density;
        int widthInPx = (int) (300 * density);

        PopupWindow popupWindow = new PopupWindow(
                popupView,
                widthInPx,
                ViewGroup.LayoutParams.WRAP_CONTENT,
                true
        );

        popupWindow.setOutsideTouchable(false);
        popupWindow.setElevation(12);
        
        root.post(() -> popupWindow.showAtLocation(root, Gravity.CENTER, 0, 0));

        TextView btnClose = popupView.findViewById(R.id.btn_close_update);
        btnClose.setOnClickListener(v -> popupWindow.dismiss());

        popupWindow.setOnDismissListener(() -> {
            root.removeView(overlay);
            root.setBackgroundColor(ContextCompat.getColor(this, R.color.main_green));
            getWindow().setStatusBarColor(getColor(R.color.main_green));
            getWindow().setNavigationBarColor(getColor(R.color.main_green));
            
            // Mark this specific update text as seen
            getSharedPreferences(UPDATE_PREFS, MODE_PRIVATE).edit()
                    .putString(KEY_LAST_UPDATE_TEXT, CURRENT_UPDATE_TEXT)
                    .apply();
        });
    }

    // When a kitap is clicked
    public void kitap(View v) {
        kitap = getResources().getResourceEntryName(v.getId()).replace("book", "");
        saveSearchText();
        startActivity(new Intent(MainActivity.this, ici.class));
        overridePendingTransition(R.anim.fade_in, R.anim.fade_out);
    }


    private String normalize(String text) {
        if (text == null) return "";
        return Normalizer.normalize(text, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .replaceAll("[^\\p{L}\\p{N}\\s]", "")
                .toLowerCase(Locale.ROOT)
                .trim();
    }


    private void updateDrawerMenuTitles() {
        // Assuming you have a NavigationView with id nav_view
        NavigationView navigationView = findViewById(R.id.navigation_view);
        if (navigationView == null) return; // safety

        Menu menu = navigationView.getMenu();
        menu.findItem(R.id.nav_home).setTitle(getString(
                getResources().getIdentifier("home" + MainActivity.currentLanguage, "string", getPackageName())));
        menu.findItem(R.id.nav_settings).setTitle(getString(
                getResources().getIdentifier("settings" + MainActivity.currentLanguage, "string", getPackageName())));
        menu.findItem(R.id.nav_saved).setTitle(getString(
                getResources().getIdentifier("saved" + MainActivity.currentLanguage, "string", getPackageName())));
        menu.findItem(R.id.nav_aboutapp).setTitle(getString(
                getResources().getIdentifier("about_app" + MainActivity.currentLanguage, "string", getPackageName())));
        menu.findItem(R.id.nav_aboutus).setTitle(getString(
                getResources().getIdentifier("about_us" + MainActivity.currentLanguage, "string", getPackageName())));
    }



    private void setupSearchListener() {
        searchEditText.addTextChangedListener(new TextWatcher() {
            private long lastChange = 0;
            private final long debounceDelay = 100;

            @Override
            public void beforeTextChanged(CharSequence s, int start, int count, int after) {
            }

            @Override
            public void onTextChanged(CharSequence s, int start, int before, int count) {
                lastChange = System.currentTimeMillis();
            }

            @Override
            public void afterTextChanged(Editable s) {
                getWindow().setStatusBarColor(getColor(R.color.main_green));
                getWindow().setNavigationBarColor(getColor(R.color.main_green));
                main.postDelayed(() -> {
                    if (System.currentTimeMillis() - lastChange >= debounceDelay) {
                        searchedText = s.toString();
                        applySearchFilter(searchedText);
                        saveSearchText();
                    }
                }, debounceDelay);
            }
        });
    }

    public void saveSearchText() {
        SharedPreferences.Editor editor = getSharedPreferences(SEARCH_PREFS, MODE_PRIVATE).edit();
        editor.putString(KEY_SEARCH_TEXT, searchedText);
        editor.apply();
    }



    private void preloadTopics() {
        kitapTopicsCache.clear();
        // Pre-fill with empty lists so indexes exist immediately
        for (int i = 0; i < 16; i++) kitapTopicsCache.add(new ArrayList<>());

        new Thread(() -> {
            for (int i = 1; i <= 16; i++) {
                List<String> topicList = new ArrayList<>();
                for (int j = 1; j <= 207; j++) {
                    int topicId = getResources().getIdentifier(
                            "K" + i + "T" + j + currentLanguage, "string", getPackageName());
                    int headerId = getResources().getIdentifier(
                            "K" + i + "T" + j + "H" + currentLanguage, "string", getPackageName());
                    if (topicId  != 0) topicList.add(normalize(getString(topicId)));
                    if (headerId != 0) topicList.add(normalize(getString(headerId)));
                }
                kitapTopicsCache.set(i - 1, topicList);
            }
        }).start();
    }


//test
    private void applySearchFilter(String query) {
        String normalizedQuery = normalize(query);

        for (int i = 0; i < bookList.size(); i++) {
            Book book = bookList.get(i);
            int bookIndex = book.getBookNumber() - 1; // 0-based for topics cache

            String kitapName = "book" + book.getBookNumber();
            String normalizedKitapName = normalize(kitapName);

            boolean matches = false;

            if (normalizedKitapName.contains(normalizedQuery)) {
                matches = true;
            }

            if (!matches && !normalizedQuery.isEmpty()) {
                List<String> topics = kitapTopicsCache.get(bookIndex);
                for (String t : topics) {
                    if (t.contains(normalizedQuery)) {
                        matches = true;
                        break;
                    }
                }
            }

            book.setVisible(matches || normalizedQuery.isEmpty());
        }

        bookAdapter.refreshFilter();
    }

    @Override
    protected void onPause() {
        super.onPause();
        saveSearchText();
        overridePendingTransition(R.anim.fade_in, R.anim.fade_out);
    }
}