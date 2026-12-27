export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: { extensions?: Json; operationName?: string; query?: string; variables?: Json };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      block_reps: {
        Row: {
          block_id: string;
          created_at: string;
          profile_id: string;
        };
        ComputedFields: never;
        Insert: {
          block_id: string;
          created_at?: string;
          profile_id?: string;
        };
        Update: {
          block_id?: string;
          created_at?: string;
          profile_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "block_reps_block_id_fkey";
            columns: ["block_id"];
            isOneToOne: false;
            referencedRelation: "blocks";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "block_reps_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      blocks: {
        Row: {
          aka: string;
          created_at: string;
          id: string;
          kind: string;
          name: string;
          place: string;
          rep_count: number;
          slug: string;
        };
        ComputedFields: never;
        Insert: {
          aka?: string;
          created_at?: string;
          id?: string;
          kind: string;
          name: string;
          place: string;
          rep_count?: number;
          slug: string;
        };
        Update: {
          aka?: string;
          created_at?: string;
          id?: string;
          kind?: string;
          name?: string;
          place?: string;
          rep_count?: number;
          slug?: string;
        };
        Relationships: [];
      };
      clique_members: {
        Row: {
          clique_id: string;
          created_at: string;
          profile_id: string;
          status: string;
        };
        ComputedFields: never;
        Insert: {
          clique_id: string;
          created_at?: string;
          profile_id?: string;
          status?: string;
        };
        Update: {
          clique_id?: string;
          created_at?: string;
          profile_id?: string;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "clique_members_clique_id_fkey";
            columns: ["clique_id"];
            isOneToOne: false;
            referencedRelation: "cliques";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "clique_members_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      cliques: {
        Row: {
          about: string;
          block_id: string | null;
          created_at: string;
          id: string;
          join_mode: string;
          member_count: number;
          name: string;
          owner_id: string;
          photo_path: string | null;
          slug: string;
          theme: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          about?: string;
          block_id?: string | null;
          created_at?: string;
          id?: string;
          join_mode?: string;
          member_count?: number;
          name: string;
          owner_id?: string;
          photo_path?: string | null;
          slug: string;
          theme?: NonNullable<Json>;
        };
        Update: {
          about?: string;
          block_id?: string | null;
          created_at?: string;
          id?: string;
          join_mode?: string;
          member_count?: number;
          name?: string;
          owner_id?: string;
          photo_path?: string | null;
          slug?: string;
          theme?: NonNullable<Json>;
        };
        Relationships: [
          {
            foreignKeyName: "cliques_block_id_fkey";
            columns: ["block_id"];
            isOneToOne: false;
            referencedRelation: "blocks";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "cliques_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      friendships: {
        Row: {
          addressee_id: string;
          created_at: string;
          requester_id: string;
          status: string;
        };
        ComputedFields: never;
        Insert: {
          addressee_id: string;
          created_at?: string;
          requester_id?: string;
          status?: string;
        };
        Update: {
          addressee_id?: string;
          created_at?: string;
          requester_id?: string;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "friendships_addressee_id_fkey";
            columns: ["addressee_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "friendships_requester_id_fkey";
            columns: ["requester_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      posts: {
        Row: {
          author_id: string;
          block_id: string | null;
          body: string;
          clique_id: string | null;
          created_at: string;
          id: string;
          kind: string;
          photo_alt: string;
          photo_path: string | null;
          track_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          author_id?: string;
          block_id?: string | null;
          body?: string;
          clique_id?: string | null;
          created_at?: string;
          id?: string;
          kind: string;
          photo_alt?: string;
          photo_path?: string | null;
          track_id?: string | null;
        };
        Update: {
          author_id?: string;
          block_id?: string | null;
          body?: string;
          clique_id?: string | null;
          created_at?: string;
          id?: string;
          kind?: string;
          photo_alt?: string;
          photo_path?: string | null;
          track_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "posts_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "posts_block_id_fkey";
            columns: ["block_id"];
            isOneToOne: false;
            referencedRelation: "blocks";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "posts_clique_id_fkey";
            columns: ["clique_id"];
            isOneToOne: false;
            referencedRelation: "cliques";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "posts_track_id_fkey";
            columns: ["track_id"];
            isOneToOne: false;
            referencedRelation: "tracks";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          about: string;
          avatar_path: string | null;
          city: string;
          created_at: string;
          display_name: string;
          headline: string;
          id: string;
          likes_heroes: string;
          likes_movies: string;
          likes_music: string;
          meet: string;
          mood: string;
          song_track_id: string | null;
          song_youtube_id: string | null;
          theme: NonNullable<Json>;
          username: string;
        };
        ComputedFields: never;
        Insert: {
          about?: string;
          avatar_path?: string | null;
          city?: string;
          created_at?: string;
          display_name: string;
          headline?: string;
          id: string;
          likes_heroes?: string;
          likes_movies?: string;
          likes_music?: string;
          meet?: string;
          mood?: string;
          song_track_id?: string | null;
          song_youtube_id?: string | null;
          theme?: NonNullable<Json>;
          username: string;
        };
        Update: {
          about?: string;
          avatar_path?: string | null;
          city?: string;
          created_at?: string;
          display_name?: string;
          headline?: string;
          id?: string;
          likes_heroes?: string;
          likes_movies?: string;
          likes_music?: string;
          meet?: string;
          mood?: string;
          song_track_id?: string | null;
          song_youtube_id?: string | null;
          theme?: NonNullable<Json>;
          username?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_song_track_id_fkey";
            columns: ["song_track_id"];
            isOneToOne: false;
            referencedRelation: "tracks";
            referencedColumns: ["id"];
          },
        ];
      };
      top_friends: {
        Row: {
          friend_id: string;
          owner_id: string;
          position: number;
        };
        ComputedFields: never;
        Insert: {
          friend_id: string;
          owner_id?: string;
          position: number;
        };
        Update: {
          friend_id?: string;
          owner_id?: string;
          position?: number;
        };
        Relationships: [
          {
            foreignKeyName: "top_friends_friend_id_fkey";
            columns: ["friend_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "top_friends_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      tracks: {
        Row: {
          artist: string;
          audio_path: string;
          cover_path: string | null;
          created_at: string;
          id: string;
          owner_id: string;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          artist: string;
          audio_path: string;
          cover_path?: string | null;
          created_at?: string;
          id?: string;
          owner_id?: string;
          title: string;
        };
        Update: {
          artist?: string;
          audio_path?: string;
          cover_path?: string | null;
          created_at?: string;
          id?: string;
          owner_id?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tracks_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      friends_feed: {
        Args: { before?: string; max_rows?: number };
        Returns: {
          author_id: string;
          block_id: string | null;
          body: string;
          clique_id: string | null;
          created_at: string;
          id: string;
          kind: string;
          photo_alt: string;
          photo_path: string | null;
          track_id: string | null;
        }[];
        SetofOptions: {
          from: "*";
          to: "posts";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      places_feed: {
        Args: { before?: string; max_rows?: number };
        Returns: {
          author_id: string;
          block_id: string | null;
          body: string;
          clique_id: string | null;
          created_at: string;
          id: string;
          kind: string;
          photo_alt: string;
          photo_path: string | null;
          track_id: string | null;
        }[];
        SetofOptions: {
          from: "*";
          to: "posts";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      set_top_friends: { Args: { friend_ids: string[] }; Returns: undefined };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const;
